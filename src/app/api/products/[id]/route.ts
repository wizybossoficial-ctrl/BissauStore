import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSql } from '@/db/client';
import { ensureSchema } from '@/db/init';
import { getSessionFromCookies } from '@/lib/server/auth';
import { ensureDatabase, jsonError } from '@/lib/server/http';
import { PRODUCT_CATEGORIES, serializeProduct, type ProductRow } from '@/lib/server/products';

export const dynamic = 'force-dynamic';

const patchProductSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(4000).optional(),
  priceXof: z.coerce.number().int().min(0).optional(),
  category: z.enum(PRODUCT_CATEGORIES as [string, ...string[]]).optional(),
  stock: z.coerce.number().int().min(0).optional(),
  imageUrl: z.string().trim().max(500000).optional(),
});

async function loadProduct(id: string) {
  const sql = getSql();
  const rows = (await sql`
    SELECT id, vendor_email, title, description, price_xof, category, stock, image_url, created_at
    FROM products WHERE id = ${id} LIMIT 1
  `) as ProductRow[];
  return rows[0] ?? null;
}

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const dbError = ensureDatabase();
  if (dbError) return dbError;

  try {
    await ensureSchema();
    const row = await loadProduct(params.id);
    if (!row) return jsonError('Produto não encontrado.', 404, 'not_found');
    return NextResponse.json({ product: serializeProduct(row) });
  } catch (error) {
    console.error('GET /api/products/[id] failed', error);
    return jsonError('Não foi possível carregar o produto.', 500, 'server_error');
  }
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const dbError = ensureDatabase();
  if (dbError) return dbError;

  const session = getSessionFromCookies();
  if (!session) return jsonError('Autenticação necessária.', 401, 'unauthorized');

  const body = await request.json().catch(() => null);
  const parsed = patchProductSchema.safeParse(body);
  if (!parsed.success) return jsonError('Dados do produto inválidos.', 400, 'invalid_body');

  try {
    await ensureSchema();
    const existing = await loadProduct(params.id);
    if (!existing) return jsonError('Produto não encontrado.', 404, 'not_found');
    if (existing.vendor_email !== session.email && session.role !== 'admin') {
      return jsonError('Não tem permissão para editar este produto.', 403, 'forbidden');
    }

    const next = {
      title: parsed.data.title ?? existing.title,
      description: parsed.data.description ?? existing.description,
      price_xof: parsed.data.priceXof ?? existing.price_xof,
      category: parsed.data.category ?? existing.category,
      stock: parsed.data.stock ?? existing.stock,
      image_url: parsed.data.imageUrl ?? existing.image_url,
    };
    const sql = getSql();
    const rows = (await sql`
      UPDATE products
      SET title = ${next.title},
          description = ${next.description},
          price_xof = ${next.price_xof},
          category = ${next.category},
          stock = ${next.stock},
          image_url = ${next.image_url},
          updated_at = NOW()
      WHERE id = ${params.id}
      RETURNING id, vendor_email, title, description, price_xof, category, stock, image_url, created_at
    `) as ProductRow[];

    return NextResponse.json({ product: serializeProduct(rows[0], session.whatsappPhone) });
  } catch (error) {
    console.error('PATCH /api/products/[id] failed', error);
    return jsonError('Não foi possível atualizar o produto.', 500, 'server_error');
  }
}

export async function DELETE(_request: Request, { params }: { params: { id: string } }) {
  const dbError = ensureDatabase();
  if (dbError) return dbError;

  const session = getSessionFromCookies();
  if (!session) return jsonError('Autenticação necessária.', 401, 'unauthorized');

  try {
    await ensureSchema();
    const existing = await loadProduct(params.id);
    if (!existing) return jsonError('Produto não encontrado.', 404, 'not_found');
    if (existing.vendor_email !== session.email && session.role !== 'admin') {
      return jsonError('Não tem permissão para remover este produto.', 403, 'forbidden');
    }

    const sql = getSql();
    await sql`DELETE FROM products WHERE id = ${params.id}`;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('DELETE /api/products/[id] failed', error);
    return jsonError('Não foi possível remover o produto.', 500, 'server_error');
  }
}
