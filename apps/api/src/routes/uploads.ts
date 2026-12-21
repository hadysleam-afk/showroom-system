import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { env } from '../env';
import { asyncHandler, badRequest } from '../lib/http';
import { requireCsrf, requireOwner } from '../lib/session';
import { audit } from '../lib/audit';

const router = Router();
router.use(requireOwner);

const ALLOWED = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/avif', 'avif'],
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(env.uploadDir, { recursive: true });
    cb(null, env.uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED.get(file.mimetype) || 'bin';
    cb(null, `${Date.now()}-${randomBytes(6).toString('hex')}.${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 6 * 1024 * 1024, files: 12 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) return cb(new Error('نوع الملف غير مدعوم'));
    cb(null, true);
  },
});

const MAGIC: Array<[string, number[]]> = [
  ['jpg', [0xff, 0xd8, 0xff]],
  ['png', [0x89, 0x50, 0x4e, 0x47]],
  ['webp', [0x52, 0x49, 0x46, 0x46]],
  ['avif', [0x00, 0x00, 0x00]],
];

function looksLikeImage(filePath: string) {
  const fd = fs.openSync(filePath, 'r');
  const buffer = Buffer.alloc(12);
  fs.readSync(fd, buffer, 0, 12, 0);
  fs.closeSync(fd);
  return MAGIC.some(([, bytes]) => bytes.every((b, i) => buffer[i] === b));
}

router.post(
  '/',
  requireCsrf,
  upload.array('files', 12),
  asyncHandler(async (req, res) => {
    const files = (req.files as Express.Multer.File[]) || [];
    if (!files.length) throw badRequest('لم يتم اختيار صور');
    const saved: { url: string; filename: string }[] = [];
    for (const file of files) {
      const full = path.join(env.uploadDir, path.basename(file.filename));
      if (!looksLikeImage(full)) {
        fs.unlinkSync(full);
        continue;
      }
      saved.push({ url: `/uploads/${path.basename(file.filename)}`, filename: file.originalname });
    }
    if (!saved.length) throw badRequest('الملفات ليست صورًا صالحة');
    await audit(req, 'upload.images', 'upload', undefined, { count: saved.length });
    res.status(201).json({ files: saved });
  }),
);

export default router;
