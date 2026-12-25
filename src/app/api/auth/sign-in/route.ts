import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSql } from '@/db/client';
import { ensureSchema } from '@/db/init';
import { setSessionCookie, verifyPassword, type UserRole } from '@/lib/server/auth';
import { ensureDatabase, jsonError, normalizeEmail } from '@/lib/server/http';

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

interface VendorRow {
  email: string;
  password_hash: string;
  store_name: string;
  whatsapp_phone: string;
  role: string;
}

export async function POST(request: Request) {
  const dbError = ensureDatabase();
  if (dbError) return dbError;

  const body = await request.json().catch(() => null);
  const parsed = signInSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('E-mail ou palavra-passe incorretos.', 401, 'signInError');
  }

  const email = normalizeEmail(parsed.data.email);

  try {
    await ensureSchema();
    const sql = getSql();
    const rows = (await sql`
      SELECT email, password_hash, store_name, whatsapp_phone, role
      FROM vendors WHERE email = ${email} LIMIT 1
    `) as VendorRow[];
    const vendor = rows[0];

    if (!vendor || !verifyPassword(parsed.data.password, vendor.password_hash)) {
      return jsonError('E-mail ou palavra-passe incorretos.', 401, 'signInError');
    }

    const user = {
      email: vendor.email,
      role: vendor.role as UserRole,
      storeName: vendor.store_name,
      whatsappPhone: vendor.whatsapp_phone,
    };
    const response = NextResponse.json({ user });
    setSessionCookie(response, user);
    return response;
  } catch (error) {
    console.error('sign-in failed', error);
    return jsonError('Não foi possível iniciar sessão.', 500, 'server_error');
  }
}
