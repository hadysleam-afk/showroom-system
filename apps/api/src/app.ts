import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { env } from './env';
import { ApiError } from './lib/http';
import { attachOwner } from './lib/session';
import publicRoutes from './routes/public';
import authRoutes from './routes/auth';
import vehicleRoutes from './routes/vehicles';
import purchaseRoutes from './routes/purchases';
import saleRoutes from './routes/sales';
import customerRoutes from './routes/customers';
import financeRoutes from './routes/finance';
import dashboardRoutes from './routes/dashboard';
import reportRoutes from './routes/reports';
import inquiryRoutes from './routes/inquiries';
import settingsRoutes from './routes/settings';
import searchRoutes from './routes/search';
import uploadRoutes from './routes/uploads';

export function createApp() {
  const app = express();

  app.set('trust proxy', env.trustProxy ? 1 : false);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      hsts: env.isProd ? { maxAge: 15552000, includeSubDomains: true } : false,
    }),
  );

  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && env.corsOrigins.length && !env.corsOrigins.includes(origin)) {
      return res.status(403).json({ error: { code: 'CORS', message: 'Origin not allowed' } });
    }
    if (origin && env.corsOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(attachOwner);

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime(), version: '1.0.0' }));

  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/admin/vehicles', vehicleRoutes);
  app.use('/api/admin/purchases', purchaseRoutes);
  app.use('/api/admin/sales', saleRoutes);
  app.use('/api/admin/customers', customerRoutes);
  app.use('/api/admin', financeRoutes);
  app.use('/api/admin/dashboard', dashboardRoutes);
  app.use('/api/admin/reports', reportRoutes);
  app.use('/api/admin/inquiries', inquiryRoutes);
  app.use('/api/admin/settings', settingsRoutes);
  app.use('/api/admin/search', searchRoutes);
  app.use('/api/admin/uploads', uploadRoutes);

  const uploadDir = env.uploadDir;
  if (fs.existsSync(uploadDir)) {
    app.use('/uploads', express.static(uploadDir, { maxAge: '7d', index: false, dotfiles: 'deny' }));
  }

  const adminDir = env.adminDir;
  const publicDir = env.publicDir;
  if (adminDir && fs.existsSync(adminDir)) {
    app.use('/admin', express.static(adminDir, { index: false, maxAge: '1h' }));
    app.get(['/admin', '/admin/*'], (_req, res) => res.sendFile(path.join(adminDir, 'index.html')));
  }
  if (publicDir && fs.existsSync(publicDir)) {
    app.use(express.static(publicDir, { index: false, maxAge: '1h' }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
      res.sendFile(path.join(publicDir, 'index.html'));
    });
  }

  app.use((_req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'المسار غير موجود' } }));

  app.use((err: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    }
    const anyErr = err as { name?: string; message?: string; code?: string };
    if (anyErr?.code === 'P2002') {
      return res.status(409).json({ error: { code: 'DUPLICATE', message: 'القيمة مستخدمة بالفعل' } });
    }
    if (anyErr?.name === 'ZodError') {
      return res.status(400).json({ error: { code: 'VALIDATION', message: 'بيانات غير صحيحة', details: anyErr } });
    }
    if (anyErr?.name === 'MulterError') {
      return res.status(400).json({ error: { code: 'UPLOAD', message: 'ملف غير صالح' } });
    }
    console.error('[api:error]', req.method, req.originalUrl, err);
    res.status(500).json({ error: { code: 'INTERNAL', message: 'حدث خطأ غير متوقع' } });
  });

  return app;
}
