import { Router } from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../db';
import { asyncHandler, badRequest, notFound, parseIntParam } from '../lib/http';
import { requireCsrf, requireOwner } from '../lib/session';
import { audit } from '../lib/audit';
import { vehicleCreateSchema } from '../lib/vehicleInput';
import { money } from '../lib/money';

const router = Router();
router.use(requireOwner);

const slugify = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

async function nextNumber(prefix: string, model: 'purchase' | 'sale') {
  const year = new Date().getFullYear();
  const like = `${prefix}-${year}-`;
  const last =
    model === 'purchase'
      ? await prisma.purchase.findFirst({ where: { number: { startsWith: like } }, orderBy: { number: 'desc' }, select: { number: true } })
      : await prisma.sale.findFirst({ where: { number: { startsWith: like } }, orderBy: { number: 'desc' }, select: { number: true } });
  const seq = last ? Number(last.number.split('-').pop()) + 1 : 1;
  return `${like}${String(seq).padStart(4, '0')}`;
}

const purchaseSchema = z.object({
  vehicle: vehicleCreateSchema.omit({ status: true, images: true }).extend({
    images: z.array(z.object({ url: z.string().min(1).max(1000), alt: z.string().max(200).optional() })).max(12).optional(),
  }),
  sellerName: z.string().trim().min(2).max(120),
  sellerPhone: z.string().trim().max(20).optional().or(z.literal('')),
  date: z.string(),
  price: z.coerce.number().min(0),
  paymentMethod: z.enum(['CASH', 'BANK_TRANSFER', 'CHEQUE', 'INSTALLMENTS', 'OTHER']).default('CASH'),
  amountPaid: z.coerce.number().min(0),
  extraExpenses: z.coerce.number().min(0).default(0),
  documents: z.string().max(500).optional().or(z.literal('')),
  notes: z.string().max(2000).optional().or(z.literal('')),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const page = parseIntParam(q.page, 1, 1, 1000);
    const pageSize = parseIntParam(q.pageSize, 20, 1, 100);
    const where: Prisma.PurchaseWhereInput = {};
    if (q.q) {
      where.OR = [
        { number: { contains: q.q, mode: 'insensitive' } },
        { sellerName: { contains: q.q, mode: 'insensitive' } },
        { sellerPhone: { contains: q.q } },
        { vehicle: { ref: { contains: q.q, mode: 'insensitive' } } },
        { vehicle: { brand: { contains: q.q, mode: 'insensitive' } } },
        { vehicle: { model: { contains: q.q, mode: 'insensitive' } } },
      ];
    }
    if (q.from || q.to) where.date = { ...(q.from ? { gte: new Date(q.from) } : {}), ...(q.to ? { lte: new Date(q.to) } : {}) };
    if (q.outstanding === '1') where.remainingAmount = { gt: 0 };

    const [total, items, agg] = await Promise.all([
      prisma.purchase.count({ where }),
      prisma.purchase.findMany({
        where,
        include: { vehicle: { include: { images: true } } },
        orderBy: { date: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.purchase.aggregate({ where, _sum: { price: true, amountPaid: true, remainingAmount: true } }),
    ]);

    res.json({
      items: items.map((p) => ({
        id: p.id,
        number: p.number,
        date: p.date,
        price: money(p.price),
        amountPaid: money(p.amountPaid),
        remainingAmount: money(p.remainingAmount),
        paymentMethod: p.paymentMethod,
        sellerName: p.sellerName,
        sellerPhone: p.sellerPhone,
        vehicle: {
          id: p.vehicle.id,
          ref: p.vehicle.ref,
          title: `${p.vehicle.brand} ${p.vehicle.model} ${p.vehicle.year}`,
          image: p.vehicle.images.find((i) => i.isMain)?.url ?? p.vehicle.images[0]?.url ?? null,
        },
      })),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      totals: {
        price: money(agg._sum.price ?? 0),
        amountPaid: money(agg._sum.amountPaid ?? 0),
        remaining: money(agg._sum.remainingAmount ?? 0),
      },
    });
  }),
);

router.post(
  '/',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = purchaseSchema.parse(req.body);
    const date = new Date(body.date);
    if (Number.isNaN(date.getTime())) throw badRequest('تاريخ الشراء غير صحيح');
    if (body.amountPaid > body.price) throw badRequest('المبلغ المدفوع أكبر من سعر الشراء');

    const remaining = body.price - body.amountPaid;
    const number = await nextNumber('PUR', 'purchase');
    const ref = `CAR-${Date.now().toString().slice(-6)}`;

    const result = await prisma.$transaction(async (tx) => {
      const vehicle = await tx.vehicle.create({
        data: {
          ref,
          slug: `${slugify(`${body.vehicle.brandEn}-${body.vehicle.modelEn}-${body.vehicle.year}-${ref}`)}-${ref.toLowerCase()}`,
          brand: body.vehicle.brand,
          brandEn: body.vehicle.brandEn,
          model: body.vehicle.model,
          modelEn: body.vehicle.modelEn,
          trim: body.vehicle.trim,
          year: body.vehicle.year,
          countryOfOrigin: body.vehicle.countryOfOrigin,
          exteriorColor: body.vehicle.exteriorColor,
          exteriorColorEn: body.vehicle.exteriorColorEn,
          colorCode: body.vehicle.colorCode,
          bodyType: body.vehicle.bodyType,
          mileage: body.vehicle.mileage,
          transmission: body.vehicle.transmission,
          fuelType: body.vehicle.fuelType,
          previousOwners: body.vehicle.previousOwners,
          engineNotes: body.vehicle.engineNotes,
          gearboxNotes: body.vehicle.gearboxNotes,
          condition: body.vehicle.condition,
          paintCondition: body.vehicle.paintCondition,
          repaintedParts: body.vehicle.repaintedParts,
          replacedParts: body.vehicle.replacedParts,
          accidentHistory: body.vehicle.accidentHistory,
          maintenanceNotes: body.vehicle.maintenanceNotes,
          inspectionNotes: body.vehicle.inspectionNotes,
          purchasePrice: body.price,
          purchaseDate: date,
          sellingPrice: body.vehicle.sellingPrice ?? null,
          status: 'AVAILABLE',
          acquisitionSource: body.vehicle.acquisitionSource ?? body.sellerName,
          internalNotes: body.notes || null,
          isFeatured: false,
          isPublic: true,
          statusHistory: { create: { toStatus: 'AVAILABLE', reason: 'شراء سيارة جديدة', changedBy: req.owner!.name } },
        },
      });

      if (body.vehicle.images?.length) {
        await tx.vehicleImage.createMany({
          data: body.vehicle.images.map((img, i) => ({ vehicleId: vehicle.id, url: img.url, alt: img.alt ?? null, position: i, isMain: i === 0 })),
        });
      }

      const seller = await tx.seller.create({ data: { name: body.sellerName, phone: body.sellerPhone || null } });

      const purchase = await tx.purchase.create({
        data: {
          number,
          vehicleId: vehicle.id,
          sellerId: seller.id,
          sellerName: body.sellerName,
          sellerPhone: body.sellerPhone || null,
          date,
          price: body.price,
          paymentMethod: body.paymentMethod,
          amountPaid: body.amountPaid,
          remainingAmount: remaining,
          extraExpenses: body.extraExpenses,
          documents: body.documents || null,
          notes: body.notes || null,
        },
      });

      if (body.amountPaid > 0) {
        await tx.financialTransaction.create({
          data: {
            ref: `TRX-${number}-P`,
            type: 'PURCHASE',
            direction: 'OUT',
            amount: body.amountPaid,
            date,
            method: body.paymentMethod,
            description: `دفعة شراء ${vehicle.brand} ${vehicle.model} ${vehicle.year}`,
            party: body.sellerName,
            vehicleId: vehicle.id,
            purchaseId: purchase.id,
          },
        });
      }

      if (body.extraExpenses > 0) {
        const expense = await tx.vehicleExpense.create({
          data: { vehicleId: vehicle.id, category: 'OTHER', amount: body.extraExpenses, date, description: 'مصاريف شراء إضافية' },
        });
        await tx.financialTransaction.create({
          data: {
            ref: `TRX-${number}-E${expense.id.slice(-4)}`,
            type: 'VEHICLE_EXPENSE',
            direction: 'OUT',
            amount: body.extraExpenses,
            date,
            method: body.paymentMethod,
            description: 'مصاريف شراء إضافية',
            vehicleId: vehicle.id,
          },
        });
      }

      return { vehicle, purchase };
    });

    await audit(req, 'purchase.create', 'purchase', result.purchase.id, { number, vehicle: result.vehicle.ref });
    res.status(201).json({ purchase: result.purchase, vehicle: result.vehicle });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const purchase = await prisma.purchase.findUnique({
      where: { id: req.params.id },
      include: { vehicle: { include: { images: true } }, payments: true, seller: true },
    });
    if (!purchase) throw notFound('عملية الشراء غير موجودة');
    res.json({ purchase });
  }),
);

export default router;
export { nextNumber, slugify };
