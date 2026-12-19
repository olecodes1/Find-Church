/**
 * Creates the schema and loads seed data into a Neon Postgres database.
 * Usage: DATABASE_URL=postgresql://... npm run seed
 *
 * WARNING: this drops and recreates the tables in database/postgres/schema.sql.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { neon } from '@neondatabase/serverless';
import { buildDataset } from './data.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;
if (!url) {
  console.error('Missing DATABASE_URL. Set it to your Neon connection string.');
  process.exit(1);
}

const sql = neon(url);

async function runSchema() {
  const schema = readFileSync(resolve(root, 'database/postgres/schema.sql'), 'utf8');
  // Split on statement-ending semicolons that are not inside $$ blocks.
  const statements = [];
  let current = '';
  let inDollar = false;
  for (const line of schema.split('\n')) {
    if (line.includes('$$')) inDollar = !inDollar;
    current += line + '\n';
    if (!inDollar && current.trimEnd().endsWith(';')) {
      const stmt = current.trim();
      if (stmt && !stmt.startsWith('--') || stmt.includes('CREATE') || stmt.includes('DROP')) {
        statements.push(stmt.replace(/;\s*$/, ''));
      }
      current = '';
    }
  }
  for (const stmt of statements) {
    const body = stmt.split('\n').filter((l) => !l.trim().startsWith('--')).join('\n').trim();
    if (!body) continue;
    await sql.query(body);
  }
  console.log(`Schema applied (${statements.length} statements, PostGIS enabled).`);
}

async function insertRows(table, columns, rows) {
  if (!rows.length) return;
  const placeholders = [];
  const params = [];
  let p = 1;
  for (const row of rows) {
    const ph = columns.map(() => `$${p++}`);
    placeholders.push(`(${ph.join(', ')})`);
    for (const col of columns) params.push(row[col] ?? null);
  }
  const text = `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${placeholders.join(', ')}`;
  await sql.query(text, params);
  console.log(`Inserted ${rows.length} rows into ${table}`);
}

const dataset = buildDataset();

await runSchema();

await insertRows('conferences',
  ['conference_id', 'district_id', 'conference_name', 'conference_president', 'conference_director', 'created_at'],
  dataset.conferences);
await insertRows('conference_provinces',
  ['conference_id', 'province'],
  dataset.provinces);
await insertRows('areas',
  ['area_id', 'district_id', 'conference_id', 'area_name', 'area_president_name', 'area_director_name', 'created_at'],
  dataset.areas);
await insertRows('churches',
  ['church_id', 'district_id', 'conference_id', 'area_id', 'local_church_name', 'local_church_president_name', 'local_church_director_name', 'address', 'city', 'province', 'latitude', 'longitude', 'pastor_name', 'contact_phone', 'contact_email', 'members', 'status', 'created_at'],
  dataset.churches);

for (const [table, col] of [['conferences', 'conference_id'], ['areas', 'area_id'], ['churches', 'church_id']]) {
  await sql.query(`SELECT setval(pg_get_serial_sequence('${table}', '${col}'), (SELECT COALESCE(MAX(${col}), 1) FROM ${table}))`);
}

console.log('Seed complete.');
