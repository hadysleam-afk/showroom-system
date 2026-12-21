import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { asyncHandler, notFound, parseIntParam } from '../lib/http';
import { requireCsrf, requireOwner } from '../lib/session';
import { audit } from '../lib/audit';
import { money } from '../lib/money';

const router = Router();
router.use(requireOwner);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const page = parseIntParam(q.page, 1, 1, 1000);
    const pageSize = parseIntParam(q.pageSize, 20, 1, 100);
    const where: Prisma.CustomerWhereInput = {};
    if (q.q) {
      where.OR = [{ name: { contains: q.q, mode: 'insensitive' } }, { phone: { contains: q.q } }, { email: { contains: q.q, mode: 'insensitive' } }];
    }
    const [total, items] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        include: { sales: { include: { vehicle: true }, orderBy: { date: 'desc' } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    res.json({
      items: items.map((c) => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        email: c.email,
        address: c.address,
        createdAt: c.createdAt,
        purchasesCount: c.sales.length,
        totalSpent: money(c.sales.reduce((s, sale) => s + Number(sale.price), 0)),
        outstanding: money(c.sales.reduce((s, sale) => s + Number(sale.remainingAmount), 0)),
        vehicles: c.sales.map((s) => ({ id: s.vehicle.id, title: `${s.vehicle.brand} ${s.vehicle.model} ${s.vehicle.year}`, ref: s.vehicle.ref, date: s.date })),
      })),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    });
  }),
);

router.post(
  '/',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        name: z.string().trim().min(2).max(120),
        phone: z.string().trim().min(6).max(20),
        email: z.string().email().optional().or(z.literal('')),
        address: z.string().max(300).optional().or(z.literal('')),
        notes: z.string().max(1000).optional().or(z.literal('')),
      })
      .parse(req.body);
    const customer = await prisma.customer.create({
      data: { name: body.name, phone: body.phone, email: body.email || null, address: body.address || null, notes: body.notes || null },
    });
    await audit(req, 'customer.create', 'customer', customer.id);
    res.status(201).json({ customer });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: { sales: { include: { vehicle: true, payments: true }, orderBy: { date: 'desc' } } },
    });
    if (!customer) throw notFound('العميل غير موجود');
    res.json({ customer });
  }),
);

router.patch(
  '/:id',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        name: z.string().trim().min(2).max(120).optional(),
        phone: z.string().trim().min(6).max(20).optional(),
        email: z.string().email().optional().or(z.literal('')),
        address: z.string().max(300).optional().or(z.literal('')),
        notes: z.string().max(1000).optional().or(z.literal('')),
      })
      .parse(req.body);
    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: {
        ...body,
        email: body.email === undefined ? undefined : body.email || null,
        address: body.address === undefined ? undefined : body.address || null,
        notes: body.notes === undefined ? undefined : body.notes || null,
      },
    });
    await audit(req, 'customer.update', 'customer', customer.id);
    res.json({ customer });
  }),
);

export default router;
