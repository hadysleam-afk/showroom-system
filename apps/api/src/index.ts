import { createApp } from './app';
import { env } from './env';
import { prisma } from './db';

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`[showroom] api listening on :${env.port} (${env.isProd ? 'production' : 'development'})`);
});

async function shutdown(signal: string) {
  console.log(`[showroom] ${signal} received, shutting down`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
