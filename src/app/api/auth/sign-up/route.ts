import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSql } from '@/db/client';
import { ensureSchema } from '@/db/init';
import { hashPassword, setSessionCookie, type UserRole } from '@/lib/server/auth';
import { ensureDatabase, jsonError, normalizeEmail } from '@/lib/server/http';
import { normalizeGwPhone } from '@/lib/formatters';

const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(200),
  fullName: z.string().trim().default(''),
  phone: z.string().min(1),
  role: z.enum(['vendor', 'admin']).default('vendor'),
  storeName: z.string().trim().default(''),
  productCategory: z.string().trim().optional(),
});

interface VendorRow {
  id: string;
  email: string;
  store_name: string;
  whatsapp_phone: string;
  role: string;
}

export async function POST(request: Request) {
  const dbError = ensureDatabase();
  if (dbError) return dbError;

  const body = await request.json().catch(() => null);
  const parsed = signUpSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Dados de registo inválidos.', 400, 'invalid_body');
  }

  const normalizedPhone = normalizeGwPhone(parsed.data.phone);
  if (!normalizedPhone) {
    return jsonError('Número de telefone da Guiné-Bissau inválido.', 400, 'phone_invalid');
  }

  const email = normalizeEmail(parsed.data.email);
  // Vendor accounts only (role is constrained to 'vendor' | 'admin' in the schema).
  const role: UserRole = 'vendor';
  const storeName = parsed.data.storeName || parsed.data.fullName || email.split('@')[0];

  try {
    await ensureSchema();
    const sql = getSql();

    const existing = (await sql`SELECT id FROM vendors WHERE email = ${email} LIMIT 1`) as Array<{ id: string }>;
    if (existing.length > 0) {
      return jsonError('Já existe uma conta com este e-mail.', 409, 'emailExists');
    }

    const passwordHash = hashPassword(parsed.data.password);
    const rows = (await sql`
      INSERT INTO vendors (email, password_hash, store_name, whatsapp_phone, role)
      VALUES (${email}, ${passwordHash}, ${storeName}, ${normalizedPhone}, ${role})
      RETURNING id, email, store_name, whatsapp_phone, role
    `) as VendorRow[];

    const vendor = rows[0];
    const response = NextResponse.json(
      {
        user: {
          email: vendor.email,
          role: vendor.role as UserRole,
          storeName: vendor.store_name,
          whatsappPhone: vendor.whatsapp_phone,
        },
      },
      { status: 201 }
    );
    setSessionCookie(response, {
      email: vendor.email,
      role: vendor.role as UserRole,
      storeName: vendor.store_name,
      whatsappPhone: vendor.whatsapp_phone,
    });
    return response;
  } catch (error) {
    console.error('sign-up failed', error);
    return jsonError('Não foi possível criar a conta.', 500, 'server_error');
  }
}
