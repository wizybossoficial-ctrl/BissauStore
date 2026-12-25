import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

/**
 * Returns true when the Neon connection string is configured.
 * Used by API routes so a missing DATABASE_URL produces a clean 503
 * instead of an unhandled driver error.
 */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

export function createSql(connectionString: string): NeonQueryFunction<false, false> {
  if (!connectionString || !connectionString.trim()) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return neon(connectionString);
}

let cachedSql: NeonQueryFunction<false, false> | null = null;

/**
 * Lazily created Neon SQL tagged-template client.
 * Usage: sql`SELECT * FROM vendors WHERE email = ${email}`
 */
export function getSql(): NeonQueryFunction<false, false> {
  if (!cachedSql) {
    cachedSql = createSql(process.env.DATABASE_URL ?? '');
  }
  return cachedSql;
}
