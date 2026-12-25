import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSql } from '@/db/client';
import { ensureSchema } from '@/db/init';
import { getSessionFromCookies } from '@/lib/server/auth';
import { ensureDatabase, jsonError } from '@/lib/server/http';
import { normalizeGwPhone } from '@/lib/formatters';

export const dynamic = 'force-dynamic';

interface OrderLineItem {
  productId: string;
  title: string;
  priceXof: number;
  quantity: number;
  vendorEmail: string;
}

interface OrderRow {
  id: string;
  vendor_email: string;
  buyer_name: string;
  buyer_phone: string;
  delivery_zone: string;
  payment_method: string;
  items_json: OrderLineItem[] | string;
  total_xof: number;
  status: string;
  created_at: unknown;
}

const orderSchema = z.object({
  buyerName: z.string().trim().min(1).max(120),
  buyerPhone: z.string().min(1),
  deliveryZone: z.string().trim().max(200).default(''),
  paymentMethod: z.enum(['payment_on_delivery']).default('payment_on_delivery'),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(999),
      })
    )
    .min(1),
});

interface ProductLookupRow {
  id: string;
  vendor_email: string;
  title: string;
  price_xof: number;
}

function parseItemsJson(value: OrderRow['items_json']) {
  if (Array.isArray(value)) return value;
  try {
    return JSON.parse(String(value)) as OrderRow['items_json'];
  } catch {
    return [];
  }
}

function rowToOrder(row: OrderRow) {
  return {
    id: row.id,
    vendorEmail: row.vendor_email,
    buyerName: row.buyer_name,
    buyerPhone: row.buyer_phone,
    deliveryZone: row.delivery_zone,
    paymentMethod: row.payment_method,
    items: parseItemsJson(row.items_json),
    totalXof: Number(row.total_xof),
    status: row.status,
    createdAt: String(row.created_at),
  };
}

export async function GET() {
  const dbError = ensureDatabase();
  if (dbError) return dbError;

  const session = getSessionFromCookies();
  if (!session) return jsonError('Autenticação necessária.', 401, 'unauthorized');

  try {
    await ensureSchema();
    const sql = getSql();
    const rows =
      session.role === 'admin'
        ? ((await sql`
            SELECT id, vendor_email, buyer_name, buyer_phone, delivery_zone, payment_method,
                   items_json, total_xof, status, created_at
            FROM orders ORDER BY created_at DESC LIMIT 200
          `) as OrderRow[])
        : ((await sql`
            SELECT id, vendor_email, buyer_name, buyer_phone, delivery_zone, payment_method,
                   items_json, total_xof, status, created_at
            FROM orders WHERE vendor_email = ${session.email} ORDER BY created_at DESC LIMIT 200
          `) as OrderRow[]);

    return NextResponse.json({ orders: rows.map(rowToOrder) });
  } catch (error) {
    console.error('GET /api/orders failed', error);
    return jsonError('Não foi possível carregar os pedidos.', 500, 'server_error');
  }
}

export async function POST(request: Request) {
  const dbError = ensureDatabase();
  if (dbError) return dbError;

  const body = await request.json().catch(() => null);
  const parsed = orderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Dados do pedido inválidos.', 400, 'invalid_body');
  }

  const buyerPhone = normalizeGwPhone(parsed.data.buyerPhone);
  if (!buyerPhone) {
    return jsonError('Número de telefone da Guiné-Bissau inválido.', 400, 'phone_invalid');
  }

  try {
    await ensureSchema();
    const sql = getSql();

    const productIds = parsed.data.items.map((item) => item.productId);
    const productRows = (await sql`
      SELECT id, vendor_email, title, price_xof
      FROM products WHERE id = ANY(${productIds})
    `) as ProductLookupRow[];
    const byId = new Map(productRows.map((row) => [row.id, row]));

    const grouped = new Map<string, Array<{ productId: string; title: string; priceXof: number; quantity: number; vendorEmail: string }>>();
    for (const item of parsed.data.items) {
      const product = byId.get(item.productId);
      if (!product) {
        return jsonError(`Produto não encontrado: ${item.productId}`, 400, 'product_not_found');
      }
      const vendorEmail = product.vendor_email.trim().toLowerCase();
      const list = grouped.get(vendorEmail) ?? [];
      list.push({
        productId: product.id,
        title: product.title,
        priceXof: Number(product.price_xof),
        quantity: item.quantity,
        vendorEmail,
      });
      grouped.set(vendorEmail, list);
    }

    const createdOrders = [];
    for (const [vendorEmail, items] of Array.from(grouped.entries())) {
      const totalXof = items.reduce((sum, item) => sum + item.priceXof * item.quantity, 0);
      const id = randomUUID();
      const rows = (await sql`
        INSERT INTO orders (id, vendor_email, buyer_name, buyer_phone, delivery_zone, payment_method, items_json, total_xof, status)
        VALUES (
          ${id}, ${vendorEmail}, ${parsed.data.buyerName}, ${buyerPhone},
          ${parsed.data.deliveryZone}, ${parsed.data.paymentMethod},
          ${JSON.stringify(items)}::jsonb, ${totalXof}, 'pending'
        )
        RETURNING id, vendor_email, buyer_name, buyer_phone, delivery_zone, payment_method,
                  items_json, total_xof, status, created_at
      `) as OrderRow[];
      createdOrders.push(rowToOrder(rows[0]));
    }

    return NextResponse.json({ orders: createdOrders }, { status: 201 });
  } catch (error) {
    console.error('POST /api/orders failed', error);
    return jsonError('Não foi possível registar o pedido.', 500, 'server_error');
  }
}
