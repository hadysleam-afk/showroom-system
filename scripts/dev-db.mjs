// Local PostgreSQL for development and tests (embedded binaries, no server install needed).
import EmbeddedPostgres from 'embedded-postgres';
import fs from 'node:fs';

const DATA_DIR = process.env.PGDATA_DIR || '/workspace/pgdata';
const PORT = Number(process.env.PGPORT || 55432);

export async function startDb({ log = false } = {}) {
  const fresh = !fs.existsSync(DATA_DIR);
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: 'postgres',
    password: 'postgres',
    port: PORT,
    persistent: true,
    onLog: log ? (m) => console.log('[pg]', m) : () => {},
  });
  if (fresh) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    await pg.initialise();
  }
  await pg.start();
  try {
    await pg.createDatabase('showroom');
  } catch {
    // database already exists
  }
  return pg;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pg = await startDb({ log: true });
  console.log(`[dev-db] postgres ready on :${PORT} (data: ${DATA_DIR})`);
  const stop = async () => { await pg.stop(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  await new Promise(() => {});
}
