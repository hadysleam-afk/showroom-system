import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { asyncHandler, badRequest, unauthorized } from '../lib/http';
import { hashPassword, passwordIssues, verifyPassword } from '../lib/password';
import { rateLimit } from '../lib/rateLimit';
import { clearSessionCookie, createSession, hashToken, newToken, requireCsrf, requireOwner, setSessionCookie } from '../lib/session';
import { audit } from '../lib/audit';

const router = Router();

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
const forgotLimiter = rateLimit({ windowMs: 30 * 60 * 1000, max: 5 });

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const body = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
    const owner = await prisma.owner.findUnique({ where: { email: body.email.toLowerCase().trim() } });
    const generic = unauthorized('البريد الإلكتروني أو كلمة السر غير صحيحة');
    if (!owner) {
      await verifyPassword(body.password, 'scrypt$0011$0022').catch(() => false);
      throw generic;
    }
    if (owner.lockedUntil && owner.lockedUntil.getTime() > Date.now()) {
      throw unauthorized('الحساب مقفول مؤقتًا بعد محاولات دخول كثيرة. جرب بعد ربع ساعة');
    }
    const ok = await verifyPassword(body.password, owner.passwordHash);
    if (!ok) {
      const failed = owner.failedLogins + 1;
      await prisma.owner.update({
        where: { id: owner.id },
        data: { failedLogins: failed, lockedUntil: failed >= 8 ? new Date(Date.now() + 15 * 60 * 1000) : null },
      });
      throw generic;
    }
    await prisma.owner.update({ where: { id: owner.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
    const session = await createSession(owner.id, req);
    setSessionCookie(res, session.token, session.expiresAt);
    await audit(req, 'login', 'owner', owner.id);
    res.json({ owner: { id: owner.id, email: owner.email, name: owner.name }, csrfToken: session.csrfToken });
  }),
);

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    if (!req.owner) throw unauthorized();
    res.json({ owner: req.owner, csrfToken: req.csrfToken });
  }),
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    if (req.sessionId) await prisma.session.delete({ where: { id: req.sessionId } }).catch(() => undefined);
    clearSessionCookie(res);
    res.json({ ok: true });
  }),
);

router.post(
  '/forgot-password',
  forgotLimiter,
  asyncHandler(async (req, res) => {
    const body = z.object({ email: z.string().email() }).parse(req.body);
    const owner = await prisma.owner.findUnique({ where: { email: body.email.toLowerCase().trim() } });
    if (owner) {
      const token = newToken(24);
      await prisma.passwordResetToken.create({
        data: { ownerId: owner.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
      });
      console.log(`[password-reset] ${owner.email} token=${token} (valid 30 minutes)`);
    }
    res.json({ ok: true, message: 'لو البريد مسجل، توكن إعادة التعيين بيظهر في سجل السيرفر لمدة ٣٠ دقيقة' });
  }),
);

router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const body = z.object({ token: z.string().min(10), password: z.string().min(10) }).parse(req.body);
    const issues = passwordIssues(body.password);
    if (issues.length) throw badRequest(issues.join(' · '));
    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(body.token) } });
    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) throw badRequest('التوكن غير صالح أو منتهي');
    const passwordHash = await hashPassword(body.password);
    await prisma.$transaction([
      prisma.owner.update({ where: { id: record.ownerId }, data: { passwordHash, failedLogins: 0, lockedUntil: null } }),
      prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      prisma.session.deleteMany({ where: { ownerId: record.ownerId } }),
    ]);
    res.json({ ok: true });
  }),
);

router.post(
  '/change-password',
  requireOwner,
  requireCsrf,
  asyncHandler(async (req, res) => {
    const body = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(10) }).parse(req.body);
    const issues = passwordIssues(body.newPassword);
    if (issues.length) throw badRequest(issues.join(' · '));
    const owner = await prisma.owner.findUniqueOrThrow({ where: { id: req.owner!.id } });
    if (!(await verifyPassword(body.currentPassword, owner.passwordHash))) throw badRequest('كلمة السر الحالية غير صحيحة');
    await prisma.owner.update({ where: { id: owner.id }, data: { passwordHash: await hashPassword(body.newPassword) } });
    await prisma.session.deleteMany({ where: { ownerId: owner.id, NOT: { id: req.sessionId } } });
    await audit(req, 'change-password', 'owner', owner.id);
    res.json({ ok: true });
  }),
);

export default router;
