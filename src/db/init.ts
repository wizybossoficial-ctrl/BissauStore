import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDatabaseConfigured, getSql } from './client';

const SCHEMA_FILE_CANDIDATES = [
  join(process.cwd(), 'src', 'db', 'schema.sql'),
  join(process.cwd(), 'db', 'schema.sql'),
];

// Mirrors src/db/schema.sql so the schema can still be applied when the SQL file
// is not bundled into the serverless function (e.g. on Vercel).
const SCHEMA_STATEMENTS = [
  `CREATE EXTENSION IF NOT EXISTS pgcrypto`,
  `CREATE TABLE IF NOT EXISTS vendors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    store_name TEXT NOT NULL,
    whatsapp_phone TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'vendor' CHECK (role IN ('vendor', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_email TEXT NOT NULL REFERENCES vendors(email) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price_xof INTEGER NOT NULL CHECK (price_xof >= 0),
    category TEXT NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    image_url TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_email TEXT NOT NULL REFERENCES vendors(email) ON DELETE CASCADE,
    buyer_name TEXT NOT NULL,
    buyer_phone TEXT NOT NULL,
    delivery_zone TEXT NOT NULL DEFAULT '',
    payment_method TEXT NOT NULL DEFAULT 'payment_on_delivery',
    items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_xof INTEGER NOT NULL CHECK (total_xof >= 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'delivered', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_products_vendor_email ON products (vendor_email)`,
  `CREATE INDEX IF NOT EXISTS idx_products_category ON products (category)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_vendor_email ON orders (vendor_email)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC)`,
];

function readSchemaFile(): string | null {
  for (const candidate of SCHEMA_FILE_CANDIDATES) {
    try {
      return readFileSync(candidate, 'utf8');
    } catch {
      // try next candidate
    }
  }
  return null;
}

let initPromise: Promise<void> | null = null;

/**
 * Idempotently applies the schema (src/db/schema.sql).
 * Safe to call from any server route; the work runs at most once per process.
 */
export async function ensureSchema(): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is not configured.');
  }
  if (!initPromise) {
    initPromise = (async () => {
      const client = getSql();
      const schemaSql = readSchemaFile();
      if (schemaSql) {
        await client.query(schemaSql);
        return;
      }
      for (const statement of SCHEMA_STATEMENTS) {
        await client.query(statement);
      }
    })().catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}
