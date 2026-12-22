'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Store } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { getCurrentLocalAccount } from '@/lib/localAuth';
import { SITE_CONFIG, buildWhatsAppUrl } from '@/lib/siteConfig';

export default function MarketplaceEmptyState() {
  const { t } = useStore();
  const [isVendor, setIsVendor] = useState(false);

  useEffect(() => {
    try {
      setIsVendor(getCurrentLocalAccount()?.role === 'vendor');
    } catch (error) {
      console.error('Error checking the current account', error);
    }
  }, []);

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-orange-100 bg-white px-6 py-10 text-center shadow-sm sm:px-10">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange">
        <Store className="h-7 w-7" />
      </div>
      <h2 className="mt-5 text-2xl font-black text-gray-900">{t.marketplace.emptyTitle}</h2>
      <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-gray-600">
        {t.marketplace.emptyDescription}
      </p>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          href={isVendor ? '/admin/products' : '/sign-up'}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-orange px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-600"
        >
          <Store className="h-4 w-4" />
          {t.marketplace.becomeVendor}
        </Link>
        <a
          href={buildWhatsAppUrl(t.contact.catalogInquiry)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100"
        >
          <MessageCircle className="h-4 w-4" />
          {t.marketplace.questionsWhatsApp}
        </a>
      </div>
      <p className="mt-4 text-xs text-gray-500">{SITE_CONFIG.whatsappDisplay}</p>
    </div>
  );
}
