// Start local postgres, run a command, then stop it. Usage: node scripts/with-db.mjs -- <cmd> [args...]
import { spawn } from 'node:child_process';
import { startDb } from './dev-db.mjs';

const sep = process.argv.indexOf('--');
const cmd = process.argv[sep + 1];
const args = process.argv.slice(sep + 2);
if (!cmd) {
  console.error('usage: node scripts/with-db.mjs -- <command> [args...]');
  process.exit(2);
}

const pg = await startDb();
console.log(`[with-db] postgres up; running: ${cmd} ${args.join(' ')}`);
const child = spawn(cmd, args, { stdio: 'inherit', env: process.env, shell: false });
const code = await new Promise((resolve) => child.on('close', resolve));
await pg.stop().catch(() => {});
process.exit(code ?? 0);
