#!/usr/bin/env node
// Aplica al proyecto de Supabase las migraciones de supabase/migrations/ que aún no tiene.
// Uso: SUPABASE_ACCESS_TOKEN=... node scripts/supabase-apply.mjs <project-ref> [--dry-run]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const ref = args.find((a) => !a.startsWith('--'));
const token = process.env.SUPABASE_ACCESS_TOKEN;

if (!ref) {
  console.error('Uso: node scripts/supabase-apply.mjs <project-ref> [--dry-run]');
  process.exit(1);
}
if (!token) {
  console.error('Falta SUPABASE_ACCESS_TOKEN');
  process.exit(1);
}

async function query(sql) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase respondió ${res.status}: ${text}`);
  return text ? JSON.parse(text) : [];
}

const dir = join(import.meta.dirname, '..', 'supabase', 'migrations');
const files = readdirSync(dir).filter((f) => /^\d+_.+\.sql$/.test(f)).sort();

await query('create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);');
const applied = new Set((await query('select version from supabase_migrations.schema_migrations')).map((r) => r.version));
const pending = files.filter((f) => !applied.has(f.split('_')[0]));

if (pending.length === 0) {
  console.log('El proyecto ya tiene todas las migraciones.');
  process.exit(0);
}

for (const f of pending) {
  const [version, ...rest] = f.replace(/\.sql$/, '').split('_');
  const name = rest.join('_');
  if (dryRun) {
    console.log(`Aplicaría ${version}_${name}`);
    continue;
  }
  const sql = readFileSync(join(dir, f), 'utf8');
  const esc = (s) => s.replaceAll("'", "''");
  // Todo o nada: la migración y su registro van en la misma transacción.
  await query(`begin;\n${sql}\n;insert into supabase_migrations.schema_migrations (version, name) values ('${esc(version)}', '${esc(name)}');\ncommit;`);
  console.log(`Aplicada ${version}_${name}`);
}
