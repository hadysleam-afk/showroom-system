import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../db';
import { env } from '../env';
import { ApiError, unauthorized } from './http';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      owner?: { id: string; email: string; name: string };
      sessionId?: string;
      csrfToken?: string;
    }
  }
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function newToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

export async function createSession(ownerId: string, req: Request) {
  const token = newToken();
  const csrfToken = newToken(24);
  const expiresAt = new Date(Date.now() + env.sessionTtlHours * 60 * 60 * 1000);
  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      csrfToken,
      ownerId,
      expiresAt,
      ip: req.ip ?? null,
      userAgent: (req.get('user-agent') || '').slice(0, 300),
    },
  });
  return { token, csrfToken, expiresAt };
}

export function setSessionCookie(res: Response, token: string, expiresAt: Date) {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    expires: expiresAt,
    path: '/',
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(env.cookieName, { path: '/' });
}

const PUBLIC_ADMIN_PATHS = new Set(['/login', '/logout', '/me', '/forgot-password', '/reset-password']);

export async function attachOwner(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[env.cookieName];
  if (!token) return next();
  const session = await prisma.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { owner: true } });
  if (!session) return next();
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return next();
  }
  req.owner = { id: session.owner.id, email: session.owner.email, name: session.owner.name };
  req.sessionId = session.id;
  req.csrfToken = session.csrfToken;
  if (Date.now() - session.lastSeenAt.getTime() > 5 * 60 * 1000) {
    prisma.session.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } }).catch(() => undefined);
  }
  next();
}

export function requireOwner(req: Request, _res: Response, next: NextFunction) {
  if (!req.owner) return next(unauthorized());
  next();
}

/** Double-submit CSRF check for state-changing admin requests. */
export function requireCsrf(req: Request, _res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (!req.owner) return next(unauthorized());
  const header = req.get('x-csrf-token') || '';
  const expected = req.csrfToken || '';
  if (!header || !expected) return next(new ApiError(403, 'CSRF', 'طلب غير موثوق (CSRF)'));
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return next(new ApiError(403, 'CSRF', 'طلب غير موثوق (CSRF)'));
  next();
}

export { PUBLIC_ADMIN_PATHS };
