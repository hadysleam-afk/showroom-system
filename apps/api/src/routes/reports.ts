import { Router } from 'express';
import ExcelJS from 'exceljs';
import { prisma } from '../db';
import { asyncHandler } from '../lib/http';
import { requireOwner } from '../lib/session';
import { money } from '../lib/money';
import { EXPENSE_LABEL, PAYMENT_LABEL, STATUS_LABEL } from '../lib/serialize';

const router = Router();
router.use(requireOwner);

function dateRange(q: Record<string, string | undefined>) {
  const from = q.from ? new Date(q.from) : undefined;
  const to = q.to ? new Date(q.to) : undefined;
  return { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) };
}

async function financialReport(q: Record<string, string | undefined>) {
  const dateFilter = dateRange(q);
  const [sales, purchases, vehicleExpenses, generalExpenses, transactions] = await Promise.all([
    prisma.sale.findMany({ where: { date: dateFilter }, include: { vehicle: { include: { expenses: true } }, customer: true }, orderBy: { date: 'desc' } }),
    prisma.purchase.findMany({ where: { date: dateFilter }, include: { vehicle: true }, orderBy: { date: 'desc' } }),
    prisma.vehicleExpense.findMany({ where: { date: dateFilter }, include: { vehicle: { select: { ref: true, brand: true, model: true, year: true } } }, orderBy: { date: 'desc' } }),
    prisma.generalExpense.findMany({ where: { date: dateFilter }, orderBy: { date: 'desc' } }),
    prisma.financialTransaction.findMany({ where: { date: dateFilter }, orderBy: { date: 'desc' } }),
  ]);

  const rows = sales.map((s) => {
    const expenses = s.vehicle.expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const cost = Number(s.vehicle.purchasePrice) + expenses;
    return {
      number: s.number,
      date: s.date,
      vehicle: `${s.vehicle.brand} ${s.vehicle.model} ${s.vehicle.year}`,
      ref: s.vehicle.ref,
      customer: s.customer.name,
      price: money(s.price),
      purchasePrice: money(s.vehicle.purchasePrice),
      expenses: money(expenses),
      profit: money(s.price) - cost,
      received: money(s.amountReceived),
      remaining: money(s.remainingAmount),
    };
  });

  const totalRevenue = rows.reduce((s, r) => s + r.price, 0);
  const totalPurchase = purchases.reduce((s, p) => s + Number(p.price), 0);
  const totalVehicleExpenses = vehicleExpenses.reduce((s, e) => s + Number(e.amount), 0);
  const totalGeneralExpenses = generalExpenses.reduce((s, e) => s + Number(e.amount), 0);
  const totalProfit = rows.reduce((s, r) => s + r.profit, 0);
  const cashIn = transactions.filter((t) => t.direction === 'IN').reduce((s, t) => s + Number(t.amount), 0);
  const cashOut = transactions.filter((t) => t.direction === 'OUT').reduce((s, t) => s + Number(t.amount), 0);

  return {
    summary: {
      salesCount: sales.length,
      revenue: money(totalRevenue),
      purchaseCosts: money(totalPurchase),
      vehicleExpenses: money(totalVehicleExpenses),
      generalExpenses: money(totalGeneralExpenses),
      realizedProfit: money(totalProfit),
      cashIn: money(cashIn),
      cashOut: money(cashOut),
      netCash: money(cashIn - cashOut),
    },
    sales: rows,
    purchases: purchases.map((p) => ({
      number: p.number,
      date: p.date,
      vehicle: `${p.vehicle.brand} ${p.vehicle.model} ${p.vehicle.year}`,
      ref: p.vehicle.ref,
      seller: p.sellerName,
      price: money(p.price),
      paid: money(p.amountPaid),
      remaining: money(p.remainingAmount),
    })),
    vehicleExpenses: vehicleExpenses.map((e) => ({
      date: e.date,
      vehicle: `${e.vehicle.brand} ${e.vehicle.model} ${e.vehicle.year}`,
      ref: e.vehicle.ref,
      category: EXPENSE_LABEL[e.category],
      amount: money(e.amount),
      description: e.description,
    })),
    generalExpenses: generalExpenses.map((e) => ({
      date: e.date,
      category: EXPENSE_LABEL[e.category],
      amount: money(e.amount),
      description: e.description,
    })),
    transactions: transactions.map((t) => ({
      ref: t.ref,
      date: t.date,
      type: t.type,
      direction: t.direction,
      amount: money(t.amount),
      method: PAYMENT_LABEL[t.method],
      party: t.party,
      description: t.description,
    })),
  };
}

router.get('/financial', asyncHandler(async (req, res) => { res.json(await financialReport(req.query as Record<string, string | undefined>)); }));

router.get(
  '/inventory',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const status = q.status ? { in: q.status.split(',') as never } : undefined;
    const vehicles = await prisma.vehicle.findMany({
      where: { deletedAt: null, ...(status ? { status } : {}) },
      include: { images: true, expenses: { select: { amount: true } } },
      orderBy: { createdAt: 'desc' },
      take: 2000,
    });
    const rows = vehicles.map((v) => {
      const expenses = v.expenses.reduce((s, e) => s + Number(e.amount), 0);
      const cost = Number(v.purchasePrice) + expenses;
      return {
        ref: v.ref,
        title: `${v.brand} ${v.model} ${v.year}`,
        status: STATUS_LABEL[v.status],
        mileage: v.mileage,
        purchasePrice: money(v.purchasePrice),
        expenses: money(expenses),
        totalCost: money(cost),
        sellingPrice: v.sellingPrice ? money(v.sellingPrice) : null,
        expectedProfit: v.sellingPrice ? money(v.sellingPrice) - cost : null,
        addedAt: v.createdAt,
      };
    });
    res.json({
      summary: { count: rows.length, totalCost: money(rows.reduce((s, r) => s + r.totalCost, 0)), totalExpectedProfit: money(rows.reduce((s, r) => s + (r.expectedProfit ?? 0), 0)) },
      rows,
    });
  }),
);

router.get(
  '/outstanding',
  asyncHandler(async (_req, res) => {
    const [sales, purchases] = await Promise.all([
      prisma.sale.findMany({ where: { remainingAmount: { gt: 0 } }, include: { customer: true, vehicle: true }, orderBy: { date: 'asc' } }),
      prisma.purchase.findMany({ where: { remainingAmount: { gt: 0 } }, include: { vehicle: true }, orderBy: { date: 'asc' } }),
    ]);
    res.json({
      customers: sales.map((s) => ({
        number: s.number,
        date: s.date,
        customer: s.customer.name,
        phone: s.customer.phone,
        vehicle: `${s.vehicle.brand} ${s.vehicle.model} ${s.vehicle.year}`,
        total: money(s.price),
        remaining: money(s.remainingAmount),
      })),
      sellers: purchases.map((p) => ({
        number: p.number,
        date: p.date,
        seller: p.sellerName,
        phone: p.sellerPhone,
        vehicle: `${p.vehicle.brand} ${p.vehicle.model} ${p.vehicle.year}`,
        total: money(p.price),
        remaining: money(p.remainingAmount),
      })),
      totals: {
        receivables: money(sales.reduce((s, x) => s + Number(x.remainingAmount), 0)),
        payables: money(purchases.reduce((s, x) => s + Number(x.remainingAmount), 0)),
      },
    });
  }),
);

function addSheet(wb: ExcelJS.Workbook, name: string, columns: { header: string; key: string; width?: number }[], rows: Record<string, unknown>[]) {
  const ws = wb.addWorksheet(name, { views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }] });
  ws.columns = columns.map((c) => ({ header: c.header, key: c.key, width: c.width ?? 18 }));
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF092328' } };
  for (const row of rows) ws.addRow(row);
  ws.eachRow((row) => { row.alignment = { horizontal: 'right', vertical: 'middle' }; });
  return ws;
}

router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const type = q.type || 'financial';
    const wb = new ExcelJS.Workbook();
    wb.creator = 'نظام إدارة المعرض';
    wb.created = new Date();

    if (type === 'inventory') {
      const vehicles = await prisma.vehicle.findMany({ where: { deletedAt: null }, include: { expenses: { select: { amount: true } } }, orderBy: { createdAt: 'desc' } });
      addSheet(wb, 'المخزون', [
        { header: 'الرقم', key: 'ref' },
        { header: 'السيارة', key: 'title', width: 32 },
        { header: 'الحالة', key: 'status' },
        { header: 'العداد', key: 'mileage' },
        { header: 'سعر الشراء', key: 'purchasePrice' },
        { header: 'المصاريف', key: 'expenses' },
        { header: 'إجمالي التكلفة', key: 'totalCost' },
        { header: 'سعر البيع', key: 'sellingPrice' },
        { header: 'الربح المتوقع', key: 'expectedProfit' },
      ], vehicles.map((v) => {
        const expenses = v.expenses.reduce((s, e) => s + Number(e.amount), 0);
        const cost = Number(v.purchasePrice) + expenses;
        return {
          ref: v.ref,
          title: `${v.brand} ${v.model} ${v.year}`,
          status: STATUS_LABEL[v.status],
          mileage: v.mileage,
          purchasePrice: money(v.purchasePrice),
          expenses: money(expenses),
          totalCost: money(cost),
          sellingPrice: v.sellingPrice ? money(v.sellingPrice) : '',
          expectedProfit: v.sellingPrice ? money(v.sellingPrice) - cost : '',
        };
      }));
    } else if (type === 'outstanding') {
      const [sales, purchases] = await Promise.all([
        prisma.sale.findMany({ where: { remainingAmount: { gt: 0 } }, include: { customer: true, vehicle: true } }),
        prisma.purchase.findMany({ where: { remainingAmount: { gt: 0 } }, include: { vehicle: true } }),
      ]);
      addSheet(wb, 'مستحقات العملاء', [
        { header: 'العقد', key: 'number' },
        { header: 'التاريخ', key: 'date' },
        { header: 'العميل', key: 'customer', width: 26 },
        { header: 'التليفون', key: 'phone' },
        { header: 'السيارة', key: 'vehicle', width: 30 },
        { header: 'الإجمالي', key: 'total' },
        { header: 'المتبقي', key: 'remaining' },
      ], sales.map((s) => ({
        number: s.number,
        date: s.date.toISOString().slice(0, 10),
        customer: s.customer.name,
        phone: s.customer.phone,
        vehicle: `${s.vehicle.brand} ${s.vehicle.model} ${s.vehicle.year}`,
        total: money(s.price),
        remaining: money(s.remainingAmount),
      })));
      addSheet(wb, 'مستحقات البائعين', [
        { header: 'الشراء', key: 'number' },
        { header: 'التاريخ', key: 'date' },
        { header: 'البائع', key: 'seller', width: 26 },
        { header: 'التليفون', key: 'phone' },
        { header: 'السيارة', key: 'vehicle', width: 30 },
        { header: 'الإجمالي', key: 'total' },
        { header: 'المتبقي', key: 'remaining' },
      ], purchases.map((p) => ({
        number: p.number,
        date: p.date.toISOString().slice(0, 10),
        seller: p.sellerName,
        phone: p.sellerPhone ?? '',
        vehicle: `${p.vehicle.brand} ${p.vehicle.model} ${p.vehicle.year}`,
        total: money(p.price),
        remaining: money(p.remainingAmount),
      })));
    } else {
      const report = await financialReport(q);
      addSheet(wb, 'الملخص', [
        { header: 'البند', key: 'label', width: 28 },
        { header: 'القيمة', key: 'value' },
      ], [
        { label: 'عدد المبيعات', value: report.summary.salesCount },
        { label: 'إجمالي المبيعات', value: report.summary.revenue },
        { label: 'تكلفة المشتريات', value: report.summary.purchaseCosts },
        { label: 'مصاريف السيارات', value: report.summary.vehicleExpenses },
        { label: 'مصاريف عامة', value: report.summary.generalExpenses },
        { label: 'الربح المحقق', value: report.summary.realizedProfit },
        { label: 'النقدية الداخلة', value: report.summary.cashIn },
        { label: 'النقدية الخارجة', value: report.summary.cashOut },
        { label: 'صافي النقدية', value: report.summary.netCash },
      ]);
      addSheet(wb, 'المبيعات', [
        { header: 'العقد', key: 'number' },
        { header: 'التاريخ', key: 'date' },
        { header: 'السيارة', key: 'vehicle', width: 30 },
        { header: 'العميل', key: 'customer', width: 24 },
        { header: 'سعر البيع', key: 'price' },
        { header: 'التكلفة', key: 'cost' },
        { header: 'الربح', key: 'profit' },
        { header: 'المستلم', key: 'received' },
        { header: 'المتبقي', key: 'remaining' },
      ], report.sales.map((s) => ({
        number: s.number,
        date: s.date.toISOString().slice(0, 10),
        vehicle: s.vehicle,
        customer: s.customer,
        price: s.price,
        cost: s.purchasePrice + s.expenses,
        profit: s.profit,
        received: s.received,
        remaining: s.remaining,
      })));
      addSheet(wb, 'المشتريات', [
        { header: 'الشراء', key: 'number' },
        { header: 'التاريخ', key: 'date' },
        { header: 'السيارة', key: 'vehicle', width: 30 },
        { header: 'البائع', key: 'seller', width: 24 },
        { header: 'السعر', key: 'price' },
        { header: 'المدفوع', key: 'paid' },
        { header: 'المتبقي', key: 'remaining' },
      ], report.purchases.map((p) => ({ ...p, date: p.date.toISOString().slice(0, 10) })));
      addSheet(wb, 'الحركة المالية', [
        { header: 'المرجع', key: 'ref', width: 24 },
        { header: 'التاريخ', key: 'date' },
        { header: 'النوع', key: 'type' },
        { header: 'الاتجاه', key: 'direction' },
        { header: 'المبلغ', key: 'amount' },
        { header: 'الطريقة', key: 'method' },
        { header: 'الطرف', key: 'party', width: 24 },
        { header: 'الوصف', key: 'description', width: 40 },
      ], report.transactions.map((t) => ({ ...t, date: t.date.toISOString().slice(0, 10), direction: t.direction === 'IN' ? 'داخل' : 'خارج' })));
    }

    const buffer = await wb.xlsx.writeBuffer();
    const filename = `report-${type}-${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(Buffer.from(buffer));
  }),
);

export default router;
