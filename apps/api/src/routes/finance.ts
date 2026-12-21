import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { asyncHandler, badRequest, notFound, parseIntParam } from '../lib/http';
import { requireCsrf, requireOwner } from '../lib/session';
import { audit } from '../lib/audit';
import { money } from '../lib/money';

const router = Router();
router.use(requireOwner);

const methodEnum = z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'INSTALLMENTS', 'OTHER']);
const categoryEnum = z.enum(['TRANSPORT', 'MAINTENANCE', 'PREPARATION', 'INSPECTION', 'DOCUMENTATION', 'OTHER']);

// ---------------------------------------------------------------- transactions

router.get(
  '/transactions',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const page = parseIntParam(q.page, 1, 1, 1000);
    const pageSize = parseIntParam(q.pageSize, 25, 1, 100);
    const where: Prisma.FinancialTransactionWhereInput = {};
    if (q.type) where.type = { in: q.type.split(',') as never };
    if (q.direction) where.direction = q.direction as never;
    if (q.from || q.to) where.date = { ...(q.from ? { gte: new Date(q.from) } : {}), ...(q.to ? { lte: new Date(q.to) } : {}) };
    if (q.q) {
      where.OR = [
        { ref: { contains: q.q, mode: 'insensitive' } },
        { description: { contains: q.q, mode: 'insensitive' } },
        { party: { contains: q.q, mode: 'insensitive' } },
      ];
    }

    const [total, items, aggIn, aggOut] = await Promise.all([
      prisma.financialTransaction.count({ where }),
      prisma.financialTransaction.findMany({
        where,
        include: { vehicle: { select: { id: true, ref: true, brand: true, model: true, year: true } } },
        orderBy: { date: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.financialTransaction.aggregate({ where: { ...where, direction: 'IN' }, _sum: { amount: true } }),
      prisma.financialTransaction.aggregate({ where: { ...where, direction: 'OUT' }, _sum: { amount: true } }),
    ]);

    res.json({
      items: items.map((t) => ({ ...t, amount: money(t.amount) })),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      totals: { in: money(aggIn._sum.amount ?? 0), out: money(aggOut._sum.amount ?? 0) },
    });
  }),
);

// ---------------------------------------------------------------- expenses

router.get(
  '/expenses',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const from = q.from ? new Date(q.from) : undefined;
    const to = q.to ? new Date(q.to) : undefined;
    const dateFilter = { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) };

    const [vehicleExpenses, generalExpenses] = await Promise.all([
      prisma.vehicleExpense.findMany({
        where: { date: dateFilter },
        include: { vehicle: { select: { id: true, ref: true, brand: true, model: true, year: true } } },
        orderBy: { date: 'desc' },
        take: 500,
      }),
      prisma.generalExpense.findMany({ where: { date: dateFilter }, orderBy: { date: 'desc' }, take: 500 }),
    ]);

    res.json({
      vehicleExpenses: vehicleExpenses.map((e) => ({ ...e, amount: money(e.amount) })),
      generalExpenses: generalExpenses.map((e) => ({ ...e, amount: money(e.amount) })),
      totals: {
        vehicle: money(vehicleExpenses.reduce((s, e) => s + Number(e.amount), 0)),
        general: money(generalExpenses.reduce((s, e) => s + Number(e.amount), 0)),
      },
    });
  }),
);

router.post(
  '/expenses/vehicle',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        vehicleId: z.string().min(1),
        category: categoryEnum,
        amount: z.coerce.number().positive(),
        date: z.string(),
        description: z.string().max(500).optional().or(z.literal('')),
        method: methodEnum.default('CASH'),
      })
      .parse(req.body);
    const vehicle = await prisma.vehicle.findFirst({ where: { id: body.vehicleId, deletedAt: null } });
    if (!vehicle) throw notFound('السيارة غير موجودة');
    const date = new Date(body.date);
    const expense = await prisma.$transaction(async (tx) => {
      const created = await tx.vehicleExpense.create({
        data: { vehicleId: vehicle.id, category: body.category, amount: body.amount, date, description: body.description || null },
      });
      await tx.financialTransaction.create({
        data: {
          ref: `TRX-EXP-${created.id.slice(-8)}`,
          type: 'VEHICLE_EXPENSE',
          direction: 'OUT',
          amount: body.amount,
          date,
          method: body.method,
          description: body.description || `مصروف على ${vehicle.brand} ${vehicle.model}`,
          vehicleId: vehicle.id,
        },
      });
      return created;
    });
    await audit(req, 'expense.vehicle.create', 'vehicleExpense', expense.id, { vehicleId: vehicle.id });
    res.status(201).json({ expense });
  }),
);

router.delete(
  '/expenses/vehicle/:id',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const expense = await prisma.vehicleExpense.findUnique({ where: { id: req.params.id } });
    if (!expense) throw notFound('المصروف غير موجود');
    await prisma.$transaction([
      prisma.vehicleExpense.delete({ where: { id: expense.id } }),
      prisma.financialTransaction.deleteMany({ where: { ref: `TRX-EXP-${expense.id.slice(-8)}` } }),
    ]);
    await audit(req, 'expense.vehicle.delete', 'vehicleExpense', expense.id);
    res.json({ ok: true });
  }),
);

router.post(
  '/expenses/general',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        category: categoryEnum,
        amount: z.coerce.number().positive(),
        date: z.string(),
        description: z.string().min(2).max(500),
        method: methodEnum.default('CASH'),
      })
      .parse(req.body);
    const date = new Date(body.date);
    const expense = await prisma.$transaction(async (tx) => {
      const created = await tx.generalExpense.create({ data: { category: body.category, amount: body.amount, date, description: body.description } });
      await tx.financialTransaction.create({
        data: {
          ref: `TRX-GEN-${created.id.slice(-8)}`,
          type: 'GENERAL_EXPENSE',
          direction: 'OUT',
          amount: body.amount,
          date,
          method: body.method,
          description: body.description,
        },
      });
      return created;
    });
    await audit(req, 'expense.general.create', 'generalExpense', expense.id);
    res.status(201).json({ expense });
  }),
);

router.delete(
  '/expenses/general/:id',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const expense = await prisma.generalExpense.findUnique({ where: { id: req.params.id } });
    if (!expense) throw notFound('المصروف غير موجود');
    await prisma.$transaction([
      prisma.generalExpense.delete({ where: { id: expense.id } }),
      prisma.financialTransaction.deleteMany({ where: { ref: `TRX-GEN-${expense.id.slice(-8)}` } }),
    ]);
    await audit(req, 'expense.general.delete', 'generalExpense', expense.id);
    res.json({ ok: true });
  }),
);

// ---------------------------------------------------------------- payments

router.get(
  '/payments',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const where: Prisma.PaymentWhereInput = {};
    if (q.from || q.to) where.date = { ...(q.from ? { gte: new Date(q.from) } : {}), ...(q.to ? { lte: new Date(q.to) } : {}) };
    const payments = await prisma.payment.findMany({
      where,
      include: { sale: { include: { customer: true } }, purchase: true },
      orderBy: { date: 'desc' },
      take: 500,
    });
    res.json({ items: payments.map((p) => ({ ...p, amount: money(p.amount) })) });
  }),
);

router.post(
  '/payments',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        kind: z.enum(['CUSTOMER', 'SELLER']),
        saleId: z.string().optional(),
        purchaseId: z.string().optional(),
        amount: z.coerce.number().positive(),
        date: z.string(),
        method: methodEnum.default('CASH'),
        notes: z.string().max(500).optional().or(z.literal('')),
      })
      .parse(req.body);

    const date = new Date(body.date);

    if (body.kind === 'CUSTOMER') {
      if (!body.saleId) throw badRequest('عقد البيع مطلوب');
      const sale = await prisma.sale.findUnique({ where: { id: body.saleId }, include: { customer: true } });
      if (!sale) throw notFound('عقد البيع غير موجود');
      if (body.amount > Number(sale.remainingAmount)) throw badRequest('المبلغ أكبر من المتبقي على العميل');
      const payment = await prisma.$transaction(async (tx) => {
        const created = await tx.payment.create({
          data: { saleId: sale.id, amount: body.amount, date, method: body.method, notes: body.notes || null },
        });
        await tx.sale.update({ where: { id: sale.id }, data: { remainingAmount: Number(sale.remainingAmount) - body.amount } });
        await tx.financialTransaction.create({
          data: {
            ref: `TRX-PAY-${created.id.slice(-8)}`,
            type: 'CUSTOMER_PAYMENT',
            direction: 'IN',
            amount: body.amount,
            date,
            method: body.method,
            description: `دفعة من العميل ${sale.customer.name} — عقد ${sale.number}`,
            party: sale.customer.name,
            vehicleId: sale.vehicleId,
            saleId: sale.id,
          },
        });
        return created;
      });
      await audit(req, 'payment.customer', 'payment', payment.id, { saleId: sale.id });
      return res.status(201).json({ payment });
    }

    if (!body.purchaseId) throw badRequest('عملية الشراء مطلوبة');
    const purchase = await prisma.purchase.findUnique({ where: { id: body.purchaseId } });
    if (!purchase) throw notFound('عملية الشراء غير موجودة');
    if (body.amount > Number(purchase.remainingAmount)) throw badRequest('المبلغ أكبر من المتبقي للبائع');
    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: { purchaseId: purchase.id, amount: body.amount, date, method: body.method, notes: body.notes || null },
      });
      await tx.purchase.update({ where: { id: purchase.id }, data: { remainingAmount: Number(purchase.remainingAmount) - body.amount } });
      await tx.financialTransaction.create({
        data: {
          ref: `TRX-PAY-${created.id.slice(-8)}`,
          type: 'SELLER_PAYMENT',
          direction: 'OUT',
          amount: body.amount,
          date,
          method: body.method,
          description: `سداد للبائع ${purchase.sellerName} — ${purchase.number}`,
          party: purchase.sellerName,
          vehicleId: purchase.vehicleId,
          purchaseId: purchase.id,
        },
      });
      return created;
    });
    await audit(req, 'payment.seller', 'payment', payment.id, { purchaseId: purchase.id });
    res.status(201).json({ payment });
  }),
);

// ---------------------------------------------------------------- outstanding

router.get(
  '/outstanding',
  asyncHandler(async (_req, res) => {
    const [sales, purchases] = await Promise.all([
      prisma.sale.findMany({
        where: { remainingAmount: { gt: 0 } },
        include: { customer: true, vehicle: { select: { ref: true, brand: true, model: true, year: true } } },
        orderBy: { date: 'asc' },
      }),
      prisma.purchase.findMany({
        where: { remainingAmount: { gt: 0 } },
        include: { vehicle: { select: { ref: true, brand: true, model: true, year: true } } },
        orderBy: { date: 'asc' },
      }),
    ]);
    res.json({
      customers: sales.map((s) => ({
        saleId: s.id,
        number: s.number,
        date: s.date,
        customer: { id: s.customer.id, name: s.customer.name, phone: s.customer.phone },
        vehicle: s.vehicle,
        remaining: money(s.remainingAmount),
      })),
      sellers: purchases.map((p) => ({
        purchaseId: p.id,
        number: p.number,
        date: p.date,
        seller: { name: p.sellerName, phone: p.sellerPhone },
        vehicle: p.vehicle,
        remaining: money(p.remainingAmount),
      })),
      totals: {
        receivables: money(sales.reduce((s, x) => s + Number(x.remainingAmount), 0)),
        payables: money(purchases.reduce((s, x) => s + Number(x.remainingAmount), 0)),
      },
    });
  }),
);

export default router;
