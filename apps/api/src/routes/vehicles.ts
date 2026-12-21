import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { badRequest, conflict, notFound, asyncHandler, parseIntParam } from '../lib/http';
import { requireCsrf, requireOwner } from '../lib/session';
import { audit } from '../lib/audit';
import { toAdminRow } from '../lib/serialize';
import { vehicleCreateSchema, vehicleUpdateSchema } from '../lib/vehicleInput';
import { money } from '../lib/money';

const router = Router();
router.use(requireOwner);

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

async function nextRef() {
  const last = await prisma.vehicle.findFirst({ orderBy: { ref: 'desc' }, select: { ref: true } });
  const n = last ? Number(last.ref.replace(/\D/g, '')) : 1000;
  return `CAR-${Number.isFinite(n) ? n + 1 : 1001}`;
}

function dateOrNull(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const page = parseIntParam(q.page, 1, 1, 1000);
    const pageSize = parseIntParam(q.pageSize, 20, 1, 100);

    const where: Record<string, unknown> = { deletedAt: null };
    if (q.q) {
      const term = q.q.trim();
      where.OR = [
        { ref: { contains: term, mode: 'insensitive' } },
        { brand: { contains: term, mode: 'insensitive' } },
        { brandEn: { contains: term, mode: 'insensitive' } },
        { model: { contains: term, mode: 'insensitive' } },
        { modelEn: { contains: term, mode: 'insensitive' } },
        { trim: { contains: term, mode: 'insensitive' } },
      ];
    }
    if (q.status) where.status = { in: q.status.split(',') };
    if (q.brand) where.brand = { in: q.brand.split(',') };
    if (q.year) where.year = Number(q.year);
    if (q.featured === '1') where.isFeatured = true;
    if (q.public === '0') where.isPublic = false;
    if (q.from || q.to) {
      where.createdAt = { ...(q.from ? { gte: new Date(q.from) } : {}), ...(q.to ? { lte: new Date(q.to) } : {}) };
    }

    const orderBy = (() => {
      switch (q.sort) {
        case 'price_asc':
          return [{ sellingPrice: 'asc' as const }];
        case 'price_desc':
          return [{ sellingPrice: 'desc' as const }];
        case 'oldest':
          return [{ createdAt: 'asc' as const }];
        case 'year_desc':
          return [{ year: 'desc' as const }];
        default:
          return [{ createdAt: 'desc' as const }];
      }
    })();

    const [total, items, counts] = await Promise.all([
      prisma.vehicle.count({ where }),
      prisma.vehicle.findMany({ where, include: { images: true, expenses: { select: { amount: true } } }, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.vehicle.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
    ]);

    res.json({
      items: items.map(toAdminRow),
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
    });
  }),
);

router.post(
  '/',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const input = vehicleCreateSchema.parse(req.body);
    const ref = await nextRef();
    const baseSlug = slugify(`${input.brandEn}-${input.modelEn}-${input.year}-${ref}`);
    const slug = `${baseSlug}-${ref.toLowerCase()}`;

    const vehicle = await prisma.$transaction(async (tx) => {
      const created = await tx.vehicle.create({
        data: {
          ref,
          slug,
          brand: input.brand,
          brandEn: input.brandEn,
          model: input.model,
          modelEn: input.modelEn,
          trim: input.trim,
          year: input.year,
          countryOfOrigin: input.countryOfOrigin,
          exteriorColor: input.exteriorColor,
          exteriorColorEn: input.exteriorColorEn,
          colorCode: input.colorCode,
          bodyType: input.bodyType,
          mileage: input.mileage,
          transmission: input.transmission,
          fuelType: input.fuelType,
          previousOwners: input.previousOwners,
          engineNotes: input.engineNotes,
          gearboxNotes: input.gearboxNotes,
          condition: input.condition,
          paintCondition: input.paintCondition,
          repaintedParts: input.repaintedParts,
          replacedParts: input.replacedParts,
          accidentHistory: input.accidentHistory,
          maintenanceNotes: input.maintenanceNotes,
          inspectionNotes: input.inspectionNotes,
          purchasePrice: input.purchasePrice,
          purchaseDate: dateOrNull(input.purchaseDate),
          sellingPrice: input.sellingPrice ?? null,
          status: input.status,
          acquisitionSource: input.acquisitionSource,
          internalNotes: input.internalNotes,
          isFeatured: input.isFeatured,
          isPublic: input.isPublic,
          statusHistory: { create: { toStatus: input.status, reason: 'إضافة السيارة للنظام', changedBy: req.owner!.name } },
        },
      });
      if (input.images?.length) {
        await tx.vehicleImage.createMany({
          data: input.images.slice(0, 12).map((img, index) => ({
            vehicleId: created.id,
            url: img.url,
            alt: img.alt ?? null,
            position: index,
            isMain: index === 0,
          })),
        });
      }
      return created;
    });

    await audit(req, 'vehicle.create', 'vehicle', vehicle.id, { ref: vehicle.ref });
    res.status(201).json({ vehicle });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const vehicle = await prisma.vehicle.findFirst({
      where: { OR: [{ id: req.params.id }, { ref: req.params.id }, { slug: req.params.id }], deletedAt: null },
      include: {
        images: { orderBy: { position: 'asc' } },
        expenses: { orderBy: { date: 'desc' } },
        statusHistory: { orderBy: { createdAt: 'desc' } },
        purchase: true,
        sale: { include: { customer: true, payments: true } },
      },
    });
    if (!vehicle) throw notFound('السيارة غير موجودة');

    const expenses = vehicle.expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const totalCost = Number(vehicle.purchasePrice) + expenses;
    const saleAmount = vehicle.sale ? Number(vehicle.sale.price) : null;
    const realizedProfit = saleAmount === null ? null : saleAmount - totalCost;
    const expectedProfit = vehicle.sellingPrice ? Number(vehicle.sellingPrice) - totalCost : null;

    res.json({
      vehicle,
      numbers: { expenses, totalCost, saleAmount, realizedProfit, expectedProfit },
    });
  }),
);

router.patch(
  '/:id',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const input = vehicleUpdateSchema.parse(req.body);
    const existing = await prisma.vehicle.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw notFound('السيارة غير موجودة');

    if (input.status && input.status !== existing.status) {
      if (existing.status === 'SOLD' && input.status === 'AVAILABLE') {
        throw conflict('سيارة مباعة لا ترجع «متاحة» إلا بعملية صريحة مع سبب. استخدم تغيير الحالة مع سبب.');
      }
    }

    const data = {
      ...input,
      purchaseDate: input.purchaseDate === undefined ? undefined : dateOrNull(input.purchaseDate),
      statusHistory:
        input.status && input.status !== existing.status
          ? { create: { fromStatus: existing.status, toStatus: input.status, reason: 'تعديل بيانات', changedBy: req.owner!.name } }
          : undefined,
    };

    const vehicle = await prisma.vehicle.update({ where: { id: existing.id }, data });
    await audit(req, 'vehicle.update', 'vehicle', vehicle.id, { fields: Object.keys(input) });
    res.json({ vehicle });
  }),
);

router.post(
  '/:id/status',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        status: z.enum(['AVAILABLE', 'RESERVED', 'SOLD', 'UNAVAILABLE']),
        reason: z.string().trim().min(3).max(500),
      })
      .parse(req.body);
    const existing = await prisma.vehicle.findFirst({ where: { id: req.params.id, deletedAt: null }, include: { sale: true } });
    if (!existing) throw notFound('السيارة غير موجودة');
    if (existing.status === body.status) throw badRequest('السيارة بالفعل في هذه الحالة');
    if (existing.status === 'SOLD' && body.status !== 'SOLD' && existing.sale) {
      throw conflict('السيارة لها عقد بيع مسجل. الغِ العقد أو سجّل مرتجع قبل تغيير الحالة');
    }
    const vehicle = await prisma.$transaction(async (tx) => {
      const updated = await tx.vehicle.update({ where: { id: existing.id }, data: { status: body.status } });
      await tx.vehicleStatusHistory.create({
        data: { vehicleId: existing.id, fromStatus: existing.status, toStatus: body.status, reason: body.reason, changedBy: req.owner!.name },
      });
      return updated;
    });
    await audit(req, 'vehicle.status', 'vehicle', vehicle.id, { from: existing.status, to: body.status, reason: body.reason });
    res.json({ vehicle });
  }),
);

router.post(
  '/:id/feature',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z.object({ isFeatured: z.boolean() }).parse(req.body);
    const vehicle = await prisma.vehicle.update({ where: { id: req.params.id }, data: { isFeatured: body.isFeatured } });
    await audit(req, 'vehicle.feature', 'vehicle', vehicle.id, { isFeatured: body.isFeatured });
    res.json({ vehicle });
  }),
);

router.delete(
  '/:id',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const existing = await prisma.vehicle.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: { sale: true, purchase: true, transactions: { take: 1 } },
    });
    if (!existing) throw notFound('السيارة غير موجودة');
    if (existing.sale || existing.status === 'SOLD') {
      throw conflict('لا يمكن حذف سيارة لها سجل بيع. تقدر تخليها «غير متاحة» بدل الحذف');
    }
    const vehicle = await prisma.vehicle.update({
      where: { id: existing.id },
      data: { deletedAt: new Date(), isPublic: false, status: 'UNAVAILABLE' },
    });
    await audit(req, 'vehicle.delete', 'vehicle', vehicle.id, { ref: vehicle.ref });
    res.json({ ok: true, id: vehicle.id });
  }),
);

router.post(
  '/:id/images',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z
      .object({ images: z.array(z.object({ url: z.string().min(1).max(1000), alt: z.string().max(200).optional() })).min(1).max(12) })
      .parse(req.body);
    const vehicle = await prisma.vehicle.findFirst({ where: { id: req.params.id, deletedAt: null }, include: { images: true } });
    if (!vehicle) throw notFound('السيارة غير موجودة');
    if (vehicle.images.length + body.images.length > 12) throw badRequest('الحد الأقصى ١٢ صورة للسيارة');
    const start = vehicle.images.length;
    await prisma.vehicleImage.createMany({
      data: body.images.map((img, i) => ({
        vehicleId: vehicle.id,
        url: img.url,
        alt: img.alt ?? null,
        position: start + i,
        isMain: vehicle.images.length === 0 && i === 0,
      })),
    });
    await audit(req, 'vehicle.images.add', 'vehicle', vehicle.id, { count: body.images.length });
    res.status(201).json({ ok: true });
  }),
);

router.delete(
  '/:id/images/:imageId',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const image = await prisma.vehicleImage.findFirst({ where: { id: req.params.imageId, vehicleId: req.params.id } });
    if (!image) throw notFound('الصورة غير موجودة');
    await prisma.vehicleImage.delete({ where: { id: image.id } });
    const rest = await prisma.vehicleImage.findMany({ where: { vehicleId: req.params.id }, orderBy: { position: 'asc' } });
    await Promise.all(rest.map((img, i) => prisma.vehicleImage.update({ where: { id: img.id }, data: { position: i, isMain: i === 0 ? img.isMain : false } })));
    if (rest.length && !rest.some((r) => r.isMain)) {
      await prisma.vehicleImage.update({ where: { id: rest[0].id }, data: { isMain: true } });
    }
    await audit(req, 'vehicle.images.delete', 'vehicle', req.params.id, { imageId: image.id });
    res.json({ ok: true });
  }),
);

router.patch(
  '/:id/images/order',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z.object({ order: z.array(z.string()).min(1) }).parse(req.body);
    const images = await prisma.vehicleImage.findMany({ where: { vehicleId: req.params.id } });
    const ids = new Set(images.map((i) => i.id));
    if (body.order.some((id) => !ids.has(id))) throw badRequest('ترتيب صور غير صالح');
    await prisma.$transaction(
      body.order.map((id, index) => prisma.vehicleImage.update({ where: { id }, data: { position: index } })),
    );
    res.json({ ok: true });
  }),
);

router.post(
  '/:id/images/:imageId/main',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const images = await prisma.vehicleImage.findMany({ where: { vehicleId: req.params.id } });
    if (!images.some((i) => i.id === req.params.imageId)) throw notFound('الصورة غير موجودة');
    await prisma.$transaction(
      images.map((img) => prisma.vehicleImage.update({ where: { id: img.id }, data: { isMain: img.id === req.params.imageId } })),
    );
    res.json({ ok: true });
  }),
);

router.get(
  '/:id/history',
  asyncHandler(async (req, res) => {
    const history = await prisma.vehicleStatusHistory.findMany({
      where: { vehicleId: req.params.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ history });
  }),
);

router.get(
  '/:id/profit',
  asyncHandler(async (req, res) => {
    const vehicle = await prisma.vehicle.findFirst({
      where: { id: req.params.id },
      include: { expenses: true, sale: true, purchase: true },
    });
    if (!vehicle) throw notFound('السيارة غير موجودة');
    const expenses = vehicle.expenses.reduce((s, e) => s + Number(e.amount), 0);
    const totalCost = Number(vehicle.purchasePrice) + expenses;
    res.json({
      purchasePrice: money(vehicle.purchasePrice),
      expenses,
      totalCost,
      saleAmount: vehicle.sale ? money(vehicle.sale.price) : null,
      realizedProfit: vehicle.sale ? money(vehicle.sale.price) - totalCost : null,
    });
  }),
);

export default router;
