import { INITIAL_PRODUCTS } from '@/lib/data';
import ProductDetailClient from './ProductDetailClient';

export function generateStaticParams() {
  const productParams = INITIAL_PRODUCTS.map((product) => ({ id: product.id }));
  return productParams.length > 0 ? productParams : [{ id: 'catalog' }];
}

export default function ProductDetailPage() {
  return <ProductDetailClient />;
}
