import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { asyncHandler, badRequest, conflict, notFound, parseIntParam } from '../lib/http';
import { requireCsrf, requireOwner } from '../lib/session';
import { audit } from '../lib/audit';
import { money } from '../lib/money';
import { nextNumber } from './purchases';

const router = Router();
router.use(requireOwner);

const saleSchema = z.object({
  vehicleId: z.string().min(1),
  customerId: z.string().optional(),
  customer: z
    .object({
      name: z.string().trim().min(2).max(120),
      phone: z.string().trim().min(6).max(20),
      email: z.string().email().optional().or(z.literal('')),
      address: z.string().max(300).optional().or(z.literal('')),
      notes: z.string().max(1000).optional().or(z.literal('')),
    })
    .optional(),
  date: z.string(),
  price: z.coerce.number().min(0),
  paymentMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'INSTALLMENTS', 'OTHER']).default('CASH'),
  amountReceived: z.coerce.number().min(0),
  notes: z.string().max(2000).optional().or(z.literal('')),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const page = parseIntParam(q.page, 1, 1, 1000);
    const pageSize = parseIntParam(q.pageSize, 20, 1, 100);
    const where: Prisma.SaleWhereInput = {};
    if (q.q) {
      where.OR = [
        { number: { contains: q.q, mode: 'insensitive' } },
        { customer: { name: { contains: q.q, mode: 'insensitive' } } },
        { customer: { phone: { contains: q.q } } },
        { vehicle: { ref: { contains: q.q, mode: 'insensitive' } } },
        { vehicle: { brand: { contains: q.q, mode: 'insensitive' } } },
        { vehicle: { model: { contains: q.q, mode: 'insensitive' } } },
      ];
    }
    if (q.from || q.to) where.date = { ...(q.from ? { gte: new Date(q.from) } : {}), ...(q.to ? { lte: new Date(q.to) } : {}) };
    if (q.outstanding === '1') where.remainingAmount = { gt: 0 };

    const [total, items, agg] = await Promise.all([
      prisma.sale.count({ where }),
      prisma.sale.findMany({
        where,
        include: { vehicle: { include: { images: true, expenses: { select: { amount: true } } } }, customer: true },
        orderBy: { date: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.sale.aggregate({ where, _sum: { price: true, amountReceived: true, remainingAmount: true } }),
    ]);

    res.json({
      items: items.map((s) => {
        const expenses = s.vehicle.expenses.reduce((sum, e) => sum + Number(e.amount), 0);
        const cost = Number(s.vehicle.purchasePrice) + expenses;
        return {
          id: s.id,
          number: s.number,
          date: s.date,
          price: money(s.price),
          amountReceived: money(s.amountReceived),
          remainingAmount: money(s.remainingAmount),
          paymentMethod: s.paymentMethod,
          profit: money(s.price) - cost,
          customer: { id: s.customer.id, name: s.customer.name, phone: s.customer.phone },
          vehicle: {
            id: s.vehicle.id,
            ref: s.vehicle.ref,
            title: `${s.vehicle.brand} ${s.vehicle.model} ${s.vehicle.year}`,
            image: s.vehicle.images.find((i) => i.isMain)?.url ?? s.vehicle.images[0]?.url ?? null,
          },
        };
      }),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      totals: {
        price: money(agg._sum.price ?? 0),
        received: money(agg._sum.amountReceived ?? 0),
        remaining: money(agg._sum.remainingAmount ?? 0),
      },
    });
  }),
);

router.post(
  '/',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = saleSchema.parse(req.body);
    const date = new Date(body.date);
    if (Number.isNaN(date.getTime())) throw badRequest('تاريخ البيع غير صحيح');
    if (body.amountReceived > body.price) throw badRequest('المبلغ المستلم أكبر من سعر البيع');
    if (!body.customerId && !body.customer) throw badRequest('بيانات العميل مطلوبة');

    const vehicle = await prisma.vehicle.findFirst({ where: { id: body.vehicleId, deletedAt: null }, include: { sale: true } });
    if (!vehicle) throw notFound('السيارة غير موجودة');
    if (vehicle.sale) throw conflict('السيارة لها عقد بيع بالفعل');
    if (vehicle.status !== 'AVAILABLE') throw conflict('السيارة غير متاحة للبيع حاليًا');

    const number = await nextNumber('SLS', 'sale');

    const result = await prisma.$transaction(async (tx) => {
      let customerId = body.customerId;
      if (!customerId && body.customer) {
        const existing = await tx.customer.findUnique({ where: { phone: body.customer.phone } });
        const customer = existing
          ? await tx.customer.update({
              where: { id: existing.id },
              data: { name: body.customer.name, email: body.customer.email || existing.email, address: body.customer.address || existing.address },
            })
          : await tx.customer.create({
              data: {
                name: body.customer.name,
                phone: body.customer.phone,
                email: body.customer.email || null,
                address: body.customer.address || null,
                notes: body.customer.notes || null,
              },
            });
        customerId = customer.id;
      }

      const sale = await tx.sale.create({
        data: {
          number,
          vehicleId: vehicle.id,
          customerId: customerId!,
          date,
          price: body.price,
          paymentMethod: body.paymentMethod,
          amountReceived: body.amountReceived,
          remainingAmount: body.price - body.amountReceived,
          notes: body.notes || null,
        },
      });

      await tx.vehicle.update({ where: { id: vehicle.id }, data: { status: 'SOLD' } });
      await tx.vehicleStatusHistory.create({
        data: { vehicleId: vehicle.id, fromStatus: vehicle.status, toStatus: 'SOLD', reason: `بيع بعقد ${number}`, changedBy: req.owner!.name },
      });

      if (body.amountReceived > 0) {
        await tx.financialTransaction.create({
          data: {
            ref: `TRX-${number}-S`,
            type: 'SALE',
            direction: 'IN',
            amount: body.amountReceived,
            date,
            method: body.paymentMethod,
            description: `بيع ${vehicle.brand} ${vehicle.model} ${vehicle.year}`,
            vehicleId: vehicle.id,
            saleId: sale.id,
          },
        });
      }

      return sale;
    });

    await audit(req, 'sale.create', 'sale', result.id, { number, vehicle: vehicle.ref });
    res.status(201).json({ sale: result });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const sale = await prisma.sale.findUnique({
      where: { id: req.params.id },
      include: { vehicle: { include: { images: true, expenses: true } }, customer: true, payments: true },
    });
    if (!sale) throw notFound('عقد البيع غير موجود');
    const expenses = sale.vehicle.expenses.reduce((s, e) => s + Number(e.amount), 0);
    const totalCost = Number(sale.vehicle.purchasePrice) + expenses;
    res.json({
      sale,
      numbers: { totalCost, expenses, profit: Number(sale.price) - totalCost, remaining: Number(sale.remainingAmount) },
    });
  }),
);

export default router;
