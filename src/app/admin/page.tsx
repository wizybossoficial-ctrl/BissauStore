'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useStore } from '@/context/StoreContext';
import { filterProductsByVendor, useVendorEmail, useVendorPhone } from '@/lib/vendor';
import VendorAdminGate from '@/components/VendorAdminGate';
import { ClipboardList, MessageCircle, Package, PlusCircle, Store } from 'lucide-react';
import { SITE_CONFIG, buildWhatsAppUrl } from '@/lib/siteConfig';
import VendorOnboarding from '@/components/VendorOnboarding';
import { api, type ApiOrder } from '@/lib/api';
import { formatXOF } from '@/lib/formatters';

export default function AdminDashboardPage() {
  return (
    <VendorAdminGate>
      <AdminDashboardContent />
    </VendorAdminGate>
  );
}

function AdminDashboardContent() {
  const { products: allProducts, t, language } = useStore();
  const vendorEmail = useVendorEmail() ?? '';
  const vendorPhone = useVendorPhone();
  const products = filterProductsByVendor(allProducts, vendorEmail);
  const inStockCount = products.filter((product) => product.inStock && product.stockCount > 0).length;
  const categoryCount = new Set(products.map((product) => product.category)).size;
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      const data = await api.listOrders();
      setOrders(data.orders);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoaded(true);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
    const onFocus = () => void loadOrders();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadOrders]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900">{t.admin.dashboardTitle}</h1>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">{t.admin.catalogBadge}</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">{t.admin.dashboardDescription}</p>
        </div>
        <Link
          href="/admin/products"
          className="px-4 py-2.5 rounded-xl bg-brand-orange hover:bg-orange-600 text-white font-bold text-xs shadow-sm flex items-center gap-2 transition"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{t.admin.manageProducts}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-white border border-gray-100 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500 font-medium">
            <span>{t.admin.productsInShowcase}</span>
            <Package className="w-4 h-4 text-brand-orange" />
          </div>
          <p className="text-2xl font-black text-gray-900">{products.length}</p>
        </div>
        <div className="p-5 rounded-3xl bg-white border border-gray-100 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500 font-medium">
            <span>{t.admin.productsAvailable}</span>
            <Store className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-gray-900">{inStockCount}</p>
        </div>
        <div className="p-5 rounded-3xl bg-white border border-gray-100 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500 font-medium">
            <span>{t.admin.categoriesRepresented}</span>
            <Package className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-gray-900">{categoryCount}</p>
        </div>
      </div>

      {products.length === 0 && <VendorOnboarding vendorPhone={vendorPhone} />}

      <section className="p-6 rounded-3xl bg-white border border-gray-100 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-brand-orange" />
            <h2 className="font-bold text-base text-gray-900">{t.admin.ordersTitle}</h2>
          </div>
          <span className="text-xs text-gray-500">
            {t.admin.ordersCount.replace('{count}', String(orders.length))}
          </span>
        </div>
        {ordersLoaded && orders.length === 0 && (
          <p className="text-xs text-gray-500">{t.admin.ordersEmpty}</p>
        )}
        {orders.length > 0 && (
          <div className="space-y-3">
            {orders.slice(0, 10).map((order) => (
              <div key={order.id} className="rounded-2xl border border-gray-100 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono text-gray-400">{order.id}</p>
                    <p className="text-sm font-bold text-gray-900">
                      {order.buyerName} · {order.buyerPhone}
                    </p>
                    {order.deliveryZone && (
                      <p className="text-xs text-gray-500">{t.checkout.deliveryZone}: {order.deliveryZone}</p>
                    )}
                  </div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                    {order.paymentMethod === 'payment_on_delivery' ? t.checkout.paymentOnDelivery : order.paymentMethod}
                  </span>
                </div>
                <ul className="text-xs text-gray-600 space-y-1">
                  {order.items.map((item) => (
                    <li key={item.productId} className="flex justify-between">
                      <span>{item.title} × {item.quantity}</span>
                      <span>{formatXOF(item.priceXof * item.quantity, language)}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-right text-sm font-black text-gray-900">{formatXOF(order.totalXof, language)}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="p-6 rounded-3xl bg-white border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-base text-gray-900">{t.admin.publicShowcase}</h2>
          <p className="text-xs text-gray-500 mt-1">{t.admin.showcaseDescription}</p>
        </div>
        <Link href="/products" className="text-sm font-semibold text-brand-orange hover:underline">
          {t.admin.viewCatalog}
        </Link>
      </div>
      <a
        href={buildWhatsAppUrl(t.contact.supportOnWhatsApp)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-col items-start gap-1 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 transition hover:bg-emerald-100 sm:flex-row sm:items-center sm:justify-between"
      >
        <span className="inline-flex items-center gap-2 font-semibold">
          <MessageCircle className="h-4 w-4" />
          {t.contact.needHelp} {t.contact.supportOnWhatsApp}
        </span>
        <span className="text-sm">
          {SITE_CONFIG.whatsappDisplay}
          {SITE_CONFIG.whatsappOnly ? ` · ${t.contact.whatsappOnly}` : ''}
        </span>
      </a>
    </div>
  );
}
