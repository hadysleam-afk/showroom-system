import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { asyncHandler, notFound, parseIntParam } from '../lib/http';
import { requireCsrf, requireOwner } from '../lib/session';
import { audit } from '../lib/audit';

const router = Router();
router.use(requireOwner);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = req.query as Record<string, string | undefined>;
    const page = parseIntParam(q.page, 1, 1, 1000);
    const pageSize = parseIntParam(q.pageSize, 20, 1, 100);
    const where = q.status ? { status: q.status as never } : {};
    const [total, items, counts] = await Promise.all([
      prisma.contactInquiry.count({ where }),
      prisma.contactInquiry.findMany({
        where,
        include: { vehicle: { select: { id: true, ref: true, brand: true, model: true, year: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.contactInquiry.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);
    res.json({
      items,
      total,
      page,
      pageSize,
      pages: Math.max(1, Math.ceil(total / pageSize)),
      counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
    });
  }),
);

router.patch(
  '/:id',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z.object({ status: z.enum(['NEW', 'CONTACTED', 'CLOSED']) }).parse(req.body);
    const exists = await prisma.contactInquiry.findUnique({ where: { id: req.params.id } });
    if (!exists) throw notFound('الاستفسار غير موجود');
    const inquiry = await prisma.contactInquiry.update({ where: { id: exists.id }, data: { status: body.status } });
    await audit(req, 'inquiry.status', 'contactInquiry', inquiry.id, { status: body.status });
    res.json({ inquiry });
  }),
);

export default router;
