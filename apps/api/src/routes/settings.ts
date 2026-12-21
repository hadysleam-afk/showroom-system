import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { asyncHandler } from '../lib/http';
import { requireCsrf, requireOwner } from '../lib/session';
import { audit } from '../lib/audit';

const router = Router();
router.use(requireOwner);

const settingsSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().max(160).optional(),
  about: z.string().max(4000).optional(),
  phone: z.string().trim().max(30).optional(),
  whatsapp: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
  workingHours: z.string().trim().max(200).optional(),
  mapsUrl: z.string().trim().max(600).optional(),
  facebook: z.string().trim().max(300).optional(),
  instagram: z.string().trim().max(300).optional(),
  tiktok: z.string().trim().max(300).optional(),
  youtube: z.string().trim().max(300).optional(),
  demoMode: z.boolean().optional(),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const settings = await prisma.dealershipSettings.upsert({ where: { id: 'main' }, update: {}, create: { id: 'main' } });
    res.json({ settings });
  }),
);

router.patch(
  '/',
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = settingsSchema.parse(req.body);
    const settings = await prisma.dealershipSettings.upsert({
      where: { id: 'main' },
      update: body,
      create: { id: 'main', ...body },
    });
    await audit(req, 'settings.update', 'dealershipSettings', 'main', { fields: Object.keys(body) });
    res.json({ settings });
  }),
);

export default router;
