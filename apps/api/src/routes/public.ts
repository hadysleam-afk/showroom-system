import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { asyncHandler, notFound, parseIntParam } from '../lib/http';
import { rateLimit } from '../lib/rateLimit';
import { toPublicCard, toPublicDetail } from '../lib/serialize';

const router = Router();

const PUBLIC_WHERE = { status: 'AVAILABLE' as const, isPublic: true, deletedAt: null };

export const publicSettings = async () => {
  const settings = await prisma.dealershipSettings.findUnique({ where: { id: 'main' } });
  if (!settings) return null;
  return {
    name: settings.name,
    tagline: settings.tagline,
    about: settings.about,
    phone: settings.phone,
    whatsapp: settings.whatsapp,
    address: settings.address,
    workingHours: settings.workingHours,
    mapsUrl: settings.mapsUrl,
    social: { facebook: settings.facebook, instagram: settings.instagram, tiktok: settings.tiktok, youtube: settings.youtube },
    demoMode: settings.demoMode,
  };
};

router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    res.json({ settings: await publicSettings() });
  }),
);

router.get(
  '/home',
  asyncHandler(async (_req, res) => {
    // Public, anonymous payload: let the CDN serve it briefly so the counters
    // paint immediately instead of waiting on a cold function + database.
    res.set('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=60');
    const [settings, availableCount, featured, recent, brands, soldCount, totalCount] = await Promise.all([
      publicSettings(),
      prisma.vehicle.count({ where: PUBLIC_WHERE }),
      prisma.vehicle.findMany({ where: { ...PUBLIC_WHERE, isFeatured: true }, include: { images: true }, orderBy: { createdAt: 'desc' }, take: 8 }),
      prisma.vehicle.findMany({ where: PUBLIC_WHERE, include: { images: true }, orderBy: { createdAt: 'desc' }, take: 8 }),
      prisma.vehicle.groupBy({ by: ['brand'], where: PUBLIC_WHERE, _count: { _all: true }, orderBy: { _count: { brand: 'desc' } }, take: 12 }),
      prisma.vehicle.count({ where: { status: 'SOLD', deletedAt: null } }),
      prisma.vehicle.count({ where: { deletedAt: null } }),
    ]);

    res.json({
      settings,
      stats: { available: availableCount, brands: brands.length, sold: soldCount, total: totalCount },
      featured: featured.map(toPublicCard),
      recent: recent.map(toPublicCard),
      brands: brands.map((b) => ({ name: b.brand, count: b._count._all })),
    });
  }),
);

router.get(
  '/vehicles',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const page = parseIntParam(q.page, 1, 1, 500);
    const pageSize = parseIntParam(q.pageSize, 12, 1, 48);

    const where: Record<string, unknown> = { ...PUBLIC_WHERE };
    if (q.q) {
      const term = q.q.trim();
      where.OR = [
        { brand: { contains: term, mode: 'insensitive' } },
        { brandEn: { contains: term, mode: 'insensitive' } },
        { model: { contains: term, mode: 'insensitive' } },
        { modelEn: { contains: term, mode: 'insensitive' } },
        { trim: { contains: term, mode: 'insensitive' } },
        { ref: { contains: term, mode: 'insensitive' } },
      ];
    }
    if (q.brand) where.brand = { in: q.brand.split(',').map((s) => s.trim()).filter(Boolean) };
    if (q.model) where.model = { in: q.model.split(',').map((s) => s.trim()).filter(Boolean) };
    if (q.bodyType) where.bodyType = { in: q.bodyType.split(',') };
    if (q.transmission) where.transmission = { in: q.transmission.split(',') };
    if (q.fuelType) where.fuelType = { in: q.fuelType.split(',') };
    if (q.condition) where.condition = { in: q.condition.split(',') };
    if (q.paintCondition) where.paintCondition = { in: q.paintCondition.split(',') };
    if (q.color) where.exteriorColor = { contains: q.color, mode: 'insensitive' };
    if (q.yearFrom || q.yearTo) {
      where.year = {
        ...(q.yearFrom ? { gte: Number(q.yearFrom) } : {}),
        ...(q.yearTo ? { lte: Number(q.yearTo) } : {}),
      };
    }
    if (q.priceMin || q.priceMax) {
      where.sellingPrice = {
        ...(q.priceMin ? { gte: Number(q.priceMin) } : {}),
        ...(q.priceMax ? { lte: Number(q.priceMax) } : {}),
      };
    }
    if (q.mileageMin || q.mileageMax) {
      where.mileage = {
        ...(q.mileageMin ? { gte: Number(q.mileageMin) } : {}),
        ...(q.mileageMax ? { lte: Number(q.mileageMax) } : {}),
      };
    }
    if (q.ownersMax) where.previousOwners = { lte: Number(q.ownersMax) };
    if (q.featured === '1') where.isFeatured = true;

    const orderBy = (() => {
      switch (q.sort) {
        case 'price_asc':
          return [{ sellingPrice: 'asc' as const }];
        case 'price_desc':
          return [{ sellingPrice: 'desc' as const }];
        case 'mileage_asc':
          return [{ mileage: 'asc' as const }];
        case 'year_desc':
          return [{ year: 'desc' as const }];
        default:
          return [{ isFeatured: 'desc' as const }, { createdAt: 'desc' as const }];
      }
    })();

    const [total, items] = await Promise.all([
      prisma.vehicle.count({ where }),
      prisma.vehicle.findMany({ where, include: { images: true }, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
    ]);

    res.json({ items: items.map(toPublicCard), total, page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)) });
  }),
);

router.get(
  '/filters',
  asyncHandler(async (_req, res) => {
    const [brands, bodies, years, priceAgg, mileageAgg] = await Promise.all([
      prisma.vehicle.groupBy({ by: ['brand'], where: PUBLIC_WHERE, _count: { _all: true }, orderBy: { brand: 'asc' } }),
      prisma.vehicle.groupBy({ by: ['bodyType'], where: PUBLIC_WHERE, _count: { _all: true } }),
      prisma.vehicle.aggregate({ where: PUBLIC_WHERE, _min: { year: true }, _max: { year: true } }),
      prisma.vehicle.aggregate({ where: PUBLIC_WHERE, _min: { sellingPrice: true }, _max: { sellingPrice: true } }),
      prisma.vehicle.aggregate({ where: PUBLIC_WHERE, _max: { mileage: true } }),
    ]);
    res.json({
      brands: brands.map((b) => ({ name: b.brand, count: b._count._all })),
      bodyTypes: bodies.map((b) => ({ code: b.bodyType, count: b._count._all })),
      year: { min: years._min.year ?? 2000, max: years._max.year ?? new Date().getFullYear() },
      price: { min: Number(priceAgg._min.sellingPrice ?? 0), max: Number(priceAgg._max.sellingPrice ?? 0) },
      mileage: { max: mileageAgg._max.mileage ?? 0 },
    });
  }),
);

router.get(
  '/featured',
  asyncHandler(async (_req, res) => {
    const items = await prisma.vehicle.findMany({
      where: { ...PUBLIC_WHERE, isFeatured: true },
      include: { images: true },
      orderBy: { createdAt: 'desc' },
      take: 12,
    });
    res.json({ items: items.map(toPublicCard) });
  }),
);

router.get(
  '/brands',
  asyncHandler(async (_req, res) => {
    const brands = await prisma.vehicle.groupBy({ by: ['brand'], where: PUBLIC_WHERE, _count: { _all: true }, orderBy: { brand: 'asc' } });
    const models = await prisma.vehicle.groupBy({ by: ['brand', 'model'], where: PUBLIC_WHERE, _count: { _all: true }, orderBy: { model: 'asc' } });
    res.json({
      brands: brands.map((b) => ({
        name: b.brand,
        count: b._count._all,
        models: models.filter((m) => m.brand === b.brand).map((m) => ({ name: m.model, count: m._count._all })),
      })),
    });
  }),
);

router.get(
  '/vehicles/:slug',
  asyncHandler(async (req, res) => {
    const vehicle = await prisma.vehicle.findFirst({
      where: { slug: req.params.slug, isPublic: true, deletedAt: null },
      include: { images: true },
    });
    if (!vehicle) throw notFound('السيارة غير موجودة');
    const similar = await prisma.vehicle.findMany({
      where: {
        ...PUBLIC_WHERE,
        id: { not: vehicle.id },
        OR: [{ brand: vehicle.brand }, { bodyType: vehicle.bodyType }],
      },
      include: { images: true },
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      take: 4,
    });
    res.json({ vehicle: toPublicDetail(vehicle), similar: similar.map(toPublicCard), settings: await publicSettings() });
  }),
);

const inquiryLimiter = rateLimit({ windowMs: 10 * 60 * 1000, max: 6 });

router.post(
  '/inquiries',
  inquiryLimiter,
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        name: z.string().trim().min(2).max(80),
        phone: z.string().trim().min(7).max(20),
        email: z.string().email().optional().or(z.literal('')),
        message: z.string().trim().min(5).max(2000),
        vehicleId: z.string().optional(),
        vehicleRef: z.string().optional(),
      })
      .parse(req.body);

    let vehicleId = body.vehicleId ?? null;
    if (!vehicleId && body.vehicleRef) {
      const vehicle = await prisma.vehicle.findUnique({ where: { ref: body.vehicleRef }, select: { id: true } });
      vehicleId = vehicle?.id ?? null;
    }
    const inquiry = await prisma.contactInquiry.create({
      data: {
        name: body.name,
        phone: body.phone,
        email: body.email || null,
        message: body.message,
        vehicleId,
        source: 'website',
      },
    });
    res.status(201).json({ ok: true, id: inquiry.id });
  }),
);

export default router;
