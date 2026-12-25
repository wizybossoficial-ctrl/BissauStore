'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, CheckCircle2, MessageCircle, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatXOF, isValidGwPhone, normalizeGwPhone } from '@/lib/formatters';
import { SITE_CONFIG, buildWhatsAppUrl } from '@/lib/siteConfig';
import { ApiError, type ApiOrder } from '@/lib/api';

function orderWhatsAppMessage(order: ApiOrder, t: any): string {
  const itemLines = order.items
    .map((item) => `- ${item.title} x${item.quantity} (${item.priceXof.toLocaleString('pt-GW')} FCFA)`)
    .join('\n');
  return `${t.checkout.orderMessageIntro} ${order.id}\n${itemLines}\n${t.checkout.total}: ${order.totalXof.toLocaleString('pt-GW')} FCFA\n${t.checkout.deliveryZone}: ${order.deliveryZone}\n${t.checkout.paymentOnDelivery}`;
}

export default function CheckoutPage() {
  const { cart, cartTotal, updateCartQuantity, removeFromCart, clearCart, createOrder, language, t, refreshProducts } = useStore();
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [deliveryZone, setDeliveryZone] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdOrders, setCreatedOrders] = useState<ApiOrder[]>([]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (cart.length === 0) return;
    if (!isValidGwPhone(buyerPhone)) {
      setError(t.account.phoneInvalid);
      return;
    }

    setIsSubmitting(true);
    try {
      const orders = await createOrder({
        buyerName,
        buyerPhone: normalizeGwPhone(buyerPhone),
        deliveryZone,
        items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
      });
      setCreatedOrders(orders);
      clearCart();
      void refreshProducts();
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError && caughtError.code === 'database_unavailable'
          ? t.account.serviceUnavailable
          : t.checkout.orderFailed
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdOrders.length > 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-6">
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8 text-center space-y-3">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
          <h1 className="text-2xl font-black text-gray-900">{t.checkout.successTitle}</h1>
          <p className="text-sm text-gray-600">{t.checkout.successDescription}</p>
        </div>

        {createdOrders.map((order) => (
          <div key={order.id} className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-gray-500">{t.checkout.orderNumber}: <span className="font-mono">{order.id}</span></p>
                <p className="text-sm font-bold text-gray-900">{order.vendorEmail}</p>
              </div>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">{t.checkout.paymentOnDelivery}</span>
            </div>
            <ul className="divide-y divide-gray-50 text-sm">
              {order.items.map((item) => (
                <li key={item.productId} className="flex justify-between py-2">
                  <span>{item.title} × {item.quantity}</span>
                  <span className="font-semibold">{formatXOF(item.priceXof * item.quantity, language)}</span>
                </li>
              ))}
            </ul>
            <p className="text-right font-black text-gray-900">{formatXOF(order.totalXof, language)}</p>
            <a
              href={buildWhatsAppUrl(orderWhatsAppMessage(order, t))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-500"
            >
              <MessageCircle className="h-4 w-4" />
              {t.checkout.confirmOnWhatsApp}
            </a>
          </div>
        ))}

        <div className="text-center">
          <Link href="/products" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-orange hover:underline">
            <ArrowLeft className="h-4 w-4" />
            {t.productDetail.backCatalog}
          </Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-5">
        <ShoppingBag className="mx-auto h-10 w-10 text-gray-300" />
        <h1 className="text-2xl font-black text-gray-900">{t.checkout.emptyTitle}</h1>
        <p className="text-sm text-gray-500">{t.checkout.emptyDescription}</p>
        <Link
          href="/products"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-600"
        >
          {t.checkout.browseCatalog}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/products" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-brand-orange transition">
        <ArrowLeft className="h-4 w-4" />
        {t.productDetail.backCatalog}
      </Link>

      <h1 className="text-2xl sm:text-3xl font-black text-gray-900">{t.checkout.title}</h1>
      <p className="mt-1 text-sm text-gray-500">{t.checkout.subtitle}</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <section className="lg:col-span-3 space-y-4">
          {cart.map((item) => (
            <div key={item.productId} className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                <Image src={item.image} alt={item.title} fill unoptimized className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-gray-900">{item.title}</p>
                <p className="text-xs text-gray-500">{formatXOF(item.price, language)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                  className="h-8 w-8 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                  aria-label={t.checkout.decrease}
                >
                  −
                </button>
                <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                  className="h-8 w-8 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                  aria-label={t.checkout.increase}
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId)}
                  className="ml-1 text-gray-400 hover:text-red-600"
                  aria-label={t.checkout.remove}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 border border-gray-100 shadow-sm">
            <span className="text-sm font-semibold text-gray-700">{t.checkout.total}</span>
            <span className="text-lg font-black text-gray-900">{formatXOF(cartTotal, language)}</span>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="lg:col-span-2 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-gray-900">{t.checkout.deliveryDetails}</h2>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-gray-700">{t.checkout.buyerName}</span>
            <input
              type="text"
              required
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder={t.account.fullNameClientPlaceholder}
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/10"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-gray-700">{t.checkout.buyerPhone}</span>
            <span className="flex">
              <span className="inline-flex items-center rounded-l-xl border border-r-0 border-gray-200 bg-gray-100 px-3 text-sm font-semibold text-gray-600">+245</span>
              <input
                type="tel"
                required
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="956 15 34 64"
                className="w-full rounded-r-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/10"
              />
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-gray-700">{t.checkout.deliveryZone}</span>
            <input
              type="text"
              required
              value={deliveryZone}
              onChange={(e) => setDeliveryZone(e.target.value)}
              placeholder={t.checkout.deliveryZonePlaceholder}
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/10"
            />
          </label>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <p className="font-bold">{t.checkout.paymentOnDelivery}</p>
            <p className="mt-0.5 text-emerald-800">{t.checkout.paymentOnDeliveryNote}</p>
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-brand-orange px-4 py-3.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:opacity-50"
          >
            {isSubmitting ? t.checkout.submitting : t.checkout.submit}
          </button>
          <p className="text-center text-[11px] text-gray-500">
            {t.checkout.supportNote} {SITE_CONFIG.whatsappDisplay}
          </p>
        </form>
      </div>
    </div>
  );
}
