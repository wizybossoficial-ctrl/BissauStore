'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useStore } from '@/context/StoreContext';
import { formatXOF } from '@/lib/formatters';
import { buildWhatsAppUrl } from '@/lib/siteConfig';
import { MessageCircle, Star, ArrowLeft, ShoppingCart } from 'lucide-react';

export default function ProductDetailClient({ productId }: { productId?: string }) {
  const params = useParams();
  const { products, language, t, addToCart } = useStore();
  const [justAdded, setJustAdded] = useState(false);

  const routeProductId = params?.id;
  const selectedProductId = productId ?? (typeof routeProductId === 'string' ? routeProductId : undefined);
  const product = products.find((p) => p.id === selectedProductId);

  useEffect(() => {
    setJustAdded(false);
  }, [selectedProductId]);

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-2xl font-bold text-gray-800">{t.productDetail.notFound}</h2>
        <p className="text-gray-500 text-sm">{t.productDetail.removed}</p>
        <Link href="/products" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange text-white text-xs font-bold">
          <ArrowLeft className="w-4 h-4" /> {t.productDetail.backCatalog}
        </Link>
      </div>
    );
  }

  const title = language === 'pt' ? product.name : product.nameEn;
  const description = language === 'pt' ? product.description : product.descriptionEn;

  const whatsappMessage = t.contact.productInquiry
    .replace('{name}', title)
    .replace('{price}', formatXOF(product.price, language));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Back button */}
      <Link
        href="/products"
        className="inline-flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-brand-orange transition"
      >
        <ArrowLeft className="w-4 h-4" /> {t.productDetail.back}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Product Image */}
        <div className="lg:col-span-6">
          <div className="relative h-80 sm:h-96 md:h-[450px] w-full rounded-3xl overflow-hidden bg-white border border-gray-100 shadow-sm">
            <Image
              src={product.image}
              alt={title}
              fill
              className="object-cover"
              priority
            />
            {product.isFlashDeal && (
              <div className="absolute top-4 left-4 bg-brand-red text-white text-xs font-bold px-3 py-1 rounded-full shadow-md">
                {t.productDetail.flashPromotion}
              </div>
            )}
          </div>
        </div>

        {/* Right: Product Info & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <span className="text-xs uppercase tracking-wider font-bold text-brand-orange">
              {t.categories[product.category]}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 leading-snug">
              {title}
            </h1>

            {/* Rating & Stock */}
            <div className="flex items-center gap-4 text-xs">
              {typeof product.rating === 'number' && typeof product.reviewsCount === 'number' && (
                <>
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star className="w-4 h-4 fill-current" />
                    <span>{product.rating}</span>
                    <span className="text-gray-400 font-normal">({product.reviewsCount} {t.products.reviews})</span>
                  </div>
                  <span className="text-gray-300">|</span>
                </>
              )}
              <span className="text-emerald-600 font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                {product.inStock && product.stockCount > 0 ? t.products.inStock : t.products.outOfStock}
                {product.inStock && product.stockCount > 0
                  ? ` (${t.productDetail.stockAt.replace('{count}', String(product.stockCount))})`
                  : ''}
              </span>
            </div>
          </div>

          {/* Pricing */}
          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/60 flex items-baseline gap-3">
            <span className="text-3xl font-black text-gray-900">
              {formatXOF(product.price, language)}
            </span>
            {product.originalPrice && (
              <span className="text-sm text-gray-400 line-through">
                {formatXOF(product.originalPrice, language)}
              </span>
            )}
            <span className="text-xs text-brand-green font-bold ml-auto">
              {t.productDetail.finalPrice}
            </span>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">{t.productDetail.description}</h3>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {description}
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <button
              type="button"
              disabled={!product.inStock || product.stockCount <= 0}
              onClick={() => {
                addToCart(product);
                setJustAdded(true);
              }}
              className="w-full py-3.5 px-4 rounded-2xl font-bold text-sm bg-brand-orange hover:bg-orange-600 text-white flex items-center justify-center gap-2 transition disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{justAdded ? t.products.addedToOrder : t.products.addToOrder}</span>
            </button>
            <Link
              href="/checkout"
              className="w-full py-2.5 px-4 rounded-2xl font-bold text-xs bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 flex items-center justify-center gap-2 transition"
            >
              {t.products.viewCart}
            </Link>
            <a
              href={buildWhatsAppUrl(whatsappMessage, product.vendorPhone)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-2xl font-bold text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center justify-center gap-2 transition"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>{t.products.inquireWhatsApp}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
