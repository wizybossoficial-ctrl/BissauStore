import type { Category, Product } from '@/lib/types';

export const PRODUCT_CATEGORIES: Category[] = [
  'eletronicos',
  'alimentacao',
  'moda',
  'eletrodomesticos',
  'beleza',
];

export const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80';

export interface ProductRow {
  id: string;
  vendor_email: string;
  title: string;
  description: string;
  price_xof: number;
  category: string;
  stock: number;
  image_url: string;
  created_at: unknown;
}

/** Shape returned by /api/products endpoints (camelCase JSON for the client). */
export interface ProductDto {
  id: string;
  vendor_email: string;
  title: string;
  description: string;
  price_xof: number;
  category: string;
  stock: number;
  image_url: string;
  created_at: string;
  whatsapp_phone: string | null;
}

export function serializeProduct(row: ProductRow, whatsappPhone?: string | null): ProductDto {
  return {
    id: row.id,
    vendor_email: row.vendor_email,
    title: row.title,
    description: row.description,
    price_xof: Number(row.price_xof),
    category: row.category,
    stock: Number(row.stock),
    image_url: row.image_url || DEFAULT_PRODUCT_IMAGE,
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    whatsapp_phone: whatsappPhone ?? null,
  };
}

export function rowToProduct(row: ProductRow, vendorPhone?: string): Product {
  const category: Category = (PRODUCT_CATEGORIES as string[]).includes(row.category)
    ? (row.category as Category)
    : 'eletronicos';
  const stock = Number(row.stock);
  return {
    id: row.id,
    name: row.title,
    nameEn: row.title,
    description: row.description,
    descriptionEn: row.description,
    price: Number(row.price_xof),
    category,
    image: row.image_url || DEFAULT_PRODUCT_IMAGE,
    inStock: stock > 0,
    stockCount: stock,
    vendorEmail: row.vendor_email,
    vendorPhone: vendorPhone || undefined,
  };
}
