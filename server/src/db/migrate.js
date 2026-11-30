import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, tx } from './pool.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');
await pool.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())');
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
  const { rowCount } = await pool.query('SELECT 1 FROM schema_migrations WHERE name=$1', [f]);
  if (rowCount) continue;
  await tx(async (run) => { await run(fs.readFileSync(path.join(dir, f), 'utf8')); await run('INSERT INTO schema_migrations(name) VALUES($1)', [f]); });
  console.log('применена миграция', f);
}
await pool.end();
