import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSql } from '@/db/client';
import { ensureSchema } from '@/db/init';
import { getSessionFromCookies } from '@/lib/server/auth';
import { ensureDatabase, jsonError } from '@/lib/server/http';
import { PRODUCT_CATEGORIES, serializeProduct, type ProductRow } from '@/lib/server/products';

type ProductCatalogRow = ProductRow & { whatsapp_phone: string | null };

export const dynamic = 'force-dynamic';

const createProductSchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).default(''),
  priceXof: z.coerce.number().int().min(0),
  category: z.enum(PRODUCT_CATEGORIES as [string, ...string[]]),
  stock: z.coerce.number().int().min(0).default(0),
  imageUrl: z.string().trim().max(500000).optional().default(''),
});

export async function GET(request: Request) {
  const dbError = ensureDatabase();
  if (dbError) return dbError;

  const { searchParams } = new URL(request.url);
  const vendorEmail = searchParams.get('vendorEmail')?.trim().toLowerCase() ?? '';
  const query = searchParams.get('q')?.trim() ?? '';

  try {
    await ensureSchema();
    const sql = getSql();

    const rows = (await sql`
      SELECT p.id, p.vendor_email, p.title, p.description, p.price_xof, p.category,
             p.stock, p.image_url, p.created_at, v.whatsapp_phone
      FROM products p
      LEFT JOIN vendors v ON v.email = p.vendor_email
      WHERE (${vendorEmail} = '' OR p.vendor_email = ${vendorEmail})
        AND (
          ${query} = ''
          OR p.title ILIKE ${'%' + query + '%'}
          OR p.description ILIKE ${'%' + query + '%'}
        )
      ORDER BY p.created_at DESC
    `) as ProductCatalogRow[];

    return NextResponse.json({
      products: rows.map((row) => serializeProduct(row, row.whatsapp_phone)),
    });
  } catch (error) {
    console.error('GET /api/products failed', error);
    return jsonError('Não foi possível carregar o catálogo.', 500, 'server_error');
  }
}

export async function POST(request: Request) {
  const dbError = ensureDatabase();
  if (dbError) return dbError;

  const session = getSessionFromCookies();
  if (!session) {
    return jsonError('Autenticação necessária.', 401, 'unauthorized');
  }
  if (session.role !== 'vendor' && session.role !== 'admin') {
    return jsonError('Apenas vendedores podem publicar produtos.', 403, 'forbidden');
  }

  const body = await request.json().catch(() => null);
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Dados do produto inválidos.', 400, 'invalid_body');
  }

  try {
    await ensureSchema();
    const sql = getSql();
    const id = parsed.data.id || randomUUID();

    const rows = (await sql`
      INSERT INTO products (id, vendor_email, title, description, price_xof, category, stock, image_url)
      VALUES (
        ${id}, ${session.email}, ${parsed.data.title}, ${parsed.data.description},
        ${parsed.data.priceXof}, ${parsed.data.category}, ${parsed.data.stock}, ${parsed.data.imageUrl}
      )
      RETURNING id, vendor_email, title, description, price_xof, category, stock, image_url, created_at
    `) as ProductRow[];

    const product = serializeProduct(rows[0], session.whatsappPhone);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error('POST /api/products failed', error);
    return jsonError('Não foi possível guardar o produto.', 500, 'server_error');
  }
}
