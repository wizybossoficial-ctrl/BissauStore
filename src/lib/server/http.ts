import { NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/db/client';

export function jsonError(message: string, status: number, code?: string): NextResponse {
  return NextResponse.json({ error: message, ...(code ? { code } : {}) }, { status });
}

export function databaseUnavailable(): NextResponse {
  return jsonError('Base de dados não configurada.', 503, 'database_unavailable');
}

export function ensureDatabase(): NextResponse | null {
  if (!isDatabaseConfigured()) {
    return databaseUnavailable();
  }
  return null;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
