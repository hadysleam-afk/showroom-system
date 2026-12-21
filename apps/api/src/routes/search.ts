import { Router } from 'express';
import { prisma } from '../db';
import { asyncHandler } from '../lib/http';
import { requireOwner } from '../lib/session';
import { money } from '../lib/money';
import { STATUS_LABEL } from '../lib/serialize';

const router = Router();
router.use(requireOwner);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.json({ q, vehicles: [], customers: [], sales: [], purchases: [] });

    const [vehicles, customers, sales, purchases] = await Promise.all([
      prisma.vehicle.findMany({
        where: {
          deletedAt: null,
          OR: [
            { ref: { contains: q, mode: 'insensitive' } },
            { brand: { contains: q, mode: 'insensitive' } },
            { brandEn: { contains: q, mode: 'insensitive' } },
            { model: { contains: q, mode: 'insensitive' } },
            { modelEn: { contains: q, mode: 'insensitive' } },
            { trim: { contains: q, mode: 'insensitive' } },
            ...(Number.isFinite(Number(q)) && Number(q) > 1990 ? [{ year: Number(q) }] : []),
          ],
        },
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: { images: { take: 1, orderBy: { position: 'asc' } } },
      }),
      prisma.customer.findMany({
        where: { OR: [{ name: { contains: q, mode: 'insensitive' } }, { phone: { contains: q } }] },
        take: 5,
      }),
      prisma.sale.findMany({
        where: { OR: [{ number: { contains: q, mode: 'insensitive' } }, { customer: { name: { contains: q, mode: 'insensitive' } } }, { vehicle: { ref: { contains: q, mode: 'insensitive' } } }] },
        take: 5,
        include: { customer: true, vehicle: true },
      }),
      prisma.purchase.findMany({
        where: { OR: [{ number: { contains: q, mode: 'insensitive' } }, { sellerName: { contains: q, mode: 'insensitive' } }, { vehicle: { ref: { contains: q, mode: 'insensitive' } } }] },
        take: 5,
        include: { vehicle: true },
      }),
    ]);

    res.json({
      q,
      vehicles: vehicles.map((v) => ({
        id: v.id,
        ref: v.ref,
        title: `${v.brand} ${v.model} ${v.year}`,
        status: STATUS_LABEL[v.status],
        image: v.images[0]?.url ?? null,
      })),
      customers: customers.map((c) => ({ id: c.id, name: c.name, phone: c.phone })),
      sales: sales.map((s) => ({ id: s.id, number: s.number, date: s.date, price: money(s.price), customer: s.customer.name, vehicle: `${s.vehicle.brand} ${s.vehicle.model} ${s.vehicle.year}` })),
      purchases: purchases.map((p) => ({ id: p.id, number: p.number, date: p.date, price: money(p.price), seller: p.sellerName, vehicle: `${p.vehicle.brand} ${p.vehicle.model} ${p.vehicle.year}` })),
    });
  }),
);

export default router;
