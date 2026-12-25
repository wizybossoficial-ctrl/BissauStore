#!/usr/bin/env node
/**
 * One-off database initializer for BissauStore.
 *
 * Usage:
 *   node scripts/init-db.mjs
 *
 * Reads DATABASE_URL from the environment or from .env.local / .env / .env.production
 * in the project root, then applies src/db/schema.sql (idempotent) to Neon Postgres
 * and verifies that the vendors, products and orders tables exist.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { neon } from '@neondatabase/serverless';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadEnvFile(fileName) {
  const filePath = join(root, fileName);
  if (!existsSync(filePath)) return;
  const contents = readFileSync(filePath, 'utf8');
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

for (const fileName of ['.env.local', '.env.production.local', '.env.production', '.env']) {
  loadEnvFile(fileName);
}

const connectionString = (process.env.DATABASE_URL || '').trim();
if (!connectionString) {
  console.error(
    'DATABASE_URL is not set. Add it to .env.local (or the environment) and run: node scripts/init-db.mjs'
  );
  process.exit(1);
}

const sql = neon(connectionString);
const schemaPath = join(root, 'src', 'db', 'schema.sql');
const schemaSql = readFileSync(schemaPath, 'utf8');

console.log('Applying', schemaPath);
await sql.query(schemaSql);

const rows = await sql.query(
  `SELECT table_name
   FROM information_schema.tables
   WHERE table_schema = 'public'
     AND table_name IN ('vendors', 'products', 'orders')
   ORDER BY table_name`
);

const found = rows.map((row) => row.table_name);
console.log('Tables found:', found.join(', ') || '(none)');

const expected = ['orders', 'products', 'vendors'];
const missing = expected.filter((name) => !found.includes(name));
if (missing.length > 0) {
  console.error('Missing tables:', missing.join(', '));
  process.exit(1);
}

console.log('Schema initialized successfully.');
