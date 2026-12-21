import { Router } from 'express';
import { prisma } from '../db';
import { asyncHandler } from '../lib/http';
import { requireOwner } from '../lib/session';
import { money } from '../lib/money';

const router = Router();
router.use(requireOwner);

function range(q: Record<string, string | undefined>) {
  const to = q.to ? new Date(q.to) : new Date();
  const from = q.from ? new Date(q.from) : new Date(to.getFullYear(), to.getMonth() - 11, 1);
  return { from, to };
}

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const { from, to } = range(req.query as Record<string, string | undefined>);
    const dateFilter = { gte: from, lte: to };

    const [statusCounts, salesInRange, purchasesInRange, vehicleExpensesInRange, generalExpensesInRange, cashIn, cashOut, recentPurchases, recentSales, recentVehicles, recentInquiries, outstandingSales, outstandingPurchases] =
      await Promise.all([
        prisma.vehicle.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
        prisma.sale.findMany({
          where: { date: dateFilter },
          select: { price: true, date: true, vehicle: { select: { purchasePrice: true, expenses: { select: { amount: true } } } } },
        }),
        prisma.purchase.findMany({ where: { date: dateFilter }, select: { price: true, amountPaid: true, date: true } }),
        prisma.vehicleExpense.aggregate({ where: { date: dateFilter }, _sum: { amount: true } }),
        prisma.generalExpense.aggregate({ where: { date: dateFilter }, _sum: { amount: true } }),
        prisma.financialTransaction.aggregate({ where: { date: dateFilter, direction: 'IN' }, _sum: { amount: true } }),
        prisma.financialTransaction.aggregate({ where: { date: dateFilter, direction: 'OUT' }, _sum: { amount: true } }),
        prisma.purchase.findMany({ orderBy: { date: 'desc' }, take: 5, include: { vehicle: { include: { images: true } } } }),
        prisma.sale.findMany({ orderBy: { date: 'desc' }, take: 5, include: { vehicle: true, customer: true } }),
        prisma.vehicle.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 5, include: { images: true } }),
        prisma.contactInquiry.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { vehicle: { select: { ref: true, brand: true, model: true, year: true } } } }),
        prisma.sale.aggregate({ where: { remainingAmount: { gt: 0 } }, _sum: { remainingAmount: true } }),
        prisma.purchase.aggregate({ where: { remainingAmount: { gt: 0 } }, _sum: { remainingAmount: true } }),
      ]);

    const inventory = { total: 0, available: 0, reserved: 0, sold: 0, unavailable: 0 };
    for (const row of statusCounts) {
      inventory.total += row._count._all;
      const key = row.status.toLowerCase() as 'available' | 'reserved' | 'sold' | 'unavailable';
      inventory[key] = row._count._all;
    }

    const revenue = salesInRange.reduce((s, x) => s + Number(x.price), 0);
    const realizedProfit = salesInRange.reduce((s, x) => {
      const vehicleExpenses = x.vehicle.expenses.reduce((es, e) => es + Number(e.amount), 0);
      return s + Number(x.price) - Number(x.vehicle.purchasePrice) - vehicleExpenses;
    }, 0);
    const purchaseCosts = purchasesInRange.reduce((s, x) => s + Number(x.price), 0);

    res.json({
      range: { from, to },
      inventory,
      financial: {
        purchaseCosts: money(purchaseCosts),
        revenue: money(revenue),
        cashReceived: money(cashIn._sum.amount ?? 0),
        cashPaid: money(cashOut._sum.amount ?? 0),
        vehicleExpenses: money(vehicleExpensesInRange._sum.amount ?? 0),
        generalExpenses: money(generalExpensesInRange._sum.amount ?? 0),
        netCash: money(Number(cashIn._sum.amount ?? 0) - Number(cashOut._sum.amount ?? 0)),
        realizedProfit: money(realizedProfit),
        receivables: money(outstandingSales._sum.remainingAmount ?? 0),
        payables: money(outstandingPurchases._sum.remainingAmount ?? 0),
        salesCount: salesInRange.length,
        purchasesCount: purchasesInRange.length,
      },
      activity: {
        recentPurchases: recentPurchases.map((p) => ({
          id: p.id,
          number: p.number,
          date: p.date,
          price: money(p.price),
          vehicle: `${p.vehicle.brand} ${p.vehicle.model} ${p.vehicle.year}`,
          ref: p.vehicle.ref,
        })),
        recentSales: recentSales.map((s) => ({
          id: s.id,
          number: s.number,
          date: s.date,
          price: money(s.price),
          vehicle: `${s.vehicle.brand} ${s.vehicle.model} ${s.vehicle.year}`,
          ref: s.vehicle.ref,
          customer: s.customer.name,
        })),
        recentVehicles: recentVehicles.map((v) => ({
          id: v.id,
          ref: v.ref,
          title: `${v.brand} ${v.model} ${v.year}`,
          status: v.status,
          image: v.images.find((i) => i.isMain)?.url ?? v.images[0]?.url ?? null,
        })),
        recentInquiries: recentInquiries.map((i) => ({
          id: i.id,
          name: i.name,
          phone: i.phone,
          message: i.message,
          createdAt: i.createdAt,
          status: i.status,
          vehicle: i.vehicle ? `${i.vehicle.brand} ${i.vehicle.model} ${i.vehicle.year}` : null,
        })),
      },
    });
  }),
);

router.get(
  '/analytics',
  asyncHandler(async (req, res) => {
    const { from, to } = range(req.query as Record<string, string | undefined>);

    const [sales, purchases, bodyTypes, brands, statuses] = await Promise.all([
      prisma.sale.findMany({
        where: { date: { gte: from, lte: to } },
        select: { price: true, date: true, vehicle: { select: { purchasePrice: true, expenses: { select: { amount: true } } } } },
      }),
      prisma.purchase.findMany({ where: { date: { gte: from, lte: to } }, select: { price: true, date: true } }),
      prisma.vehicle.groupBy({ by: ['bodyType'], where: { deletedAt: null }, _count: { _all: true } }),
      prisma.vehicle.groupBy({ by: ['brand'], where: { deletedAt: null }, _count: { _all: true }, orderBy: { _count: { brand: 'desc' } }, take: 8 }),
      prisma.vehicle.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
    ]);

    const months: Record<string, { month: string; salesValue: number; salesCount: number; purchasesValue: number; purchasesCount: number; profit: number }> = {};
    for (let i = 0; i < 12; i++) {
      const d = new Date(from.getFullYear(), from.getMonth() + i, 1);
      const key = monthKey(d);
      months[key] = { month: key, salesValue: 0, salesCount: 0, purchasesValue: 0, purchasesCount: 0, profit: 0 };
    }
    for (const s of sales) {
      const key = monthKey(new Date(s.date));
      if (!months[key]) months[key] = { month: key, salesValue: 0, salesCount: 0, purchasesValue: 0, purchasesCount: 0, profit: 0 };
      const expenses = s.vehicle.expenses.reduce((sum, e) => sum + Number(e.amount), 0);
      months[key].salesValue += Number(s.price);
      months[key].salesCount += 1;
      months[key].profit += Number(s.price) - Number(s.vehicle.purchasePrice) - expenses;
    }
    for (const p of purchases) {
      const key = monthKey(new Date(p.date));
      if (!months[key]) months[key] = { month: key, salesValue: 0, salesCount: 0, purchasesValue: 0, purchasesCount: 0, profit: 0 };
      months[key].purchasesValue += Number(p.price);
      months[key].purchasesCount += 1;
    }

    res.json({
      range: { from, to },
      monthly: Object.values(months).sort((a, b) => a.month.localeCompare(b.month)),
      inventoryDistribution: {
        byBodyType: bodyTypes.map((b) => ({ key: b.bodyType, count: b._count._all })),
        byBrand: brands.map((b) => ({ key: b.brand, count: b._count._all })),
        byStatus: statuses.map((s) => ({ key: s.status, count: s._count._all })),
      },
    });
  }),
);

export default router;
