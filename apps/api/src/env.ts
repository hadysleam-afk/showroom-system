import fs from 'node:fs';
import path from 'node:path';

function loadDotEnv() {
  const candidates = [path.resolve(process.cwd(), '.env'), path.resolve(__dirname, '../.env'), path.resolve(__dirname, '../../.env')];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const line of text.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = value;
    }
  }
}
loadDotEnv();

const isProd = process.env.NODE_ENV === 'production';

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const env = {
  isProd,
  port: Number(process.env.PORT || 4000),
  databaseUrl: required('DATABASE_URL', 'postgresql://postgres:postgres@localhost:55432/showroom?schema=public'),
  sessionSecret: required('SESSION_SECRET', isProd ? '' : 'dev-only-session-secret-change-me'),
  cookieName: process.env.SESSION_COOKIE_NAME || 'sr_session',
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS || 12),
  uploadDir: process.env.UPLOAD_DIR || path.resolve(process.cwd(), 'uploads'),
  publicDir: process.env.PUBLIC_DIR || '',
  adminDir: process.env.ADMIN_DIR || '',
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  trustProxy: process.env.TRUST_PROXY === '1' || isProd,
  ownerEmail: process.env.OWNER_EMAIL || 'owner@showroom.local',
  ownerName: process.env.OWNER_NAME || 'هادي سليم',
  /* No default owner password: a password written in this repository is a password anyone
     can read. The seed refuses to create the owner account without OWNER_PASSWORD. */
  ownerPassword: process.env.OWNER_PASSWORD || '',
  seedDemoData: process.env.SEED_DEMO_DATA !== '0',
};
