'use client';

import Link from 'next/link';
import { CheckCircle2, MessageCircle, PackagePlus } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatGwPhone } from '@/lib/formatters';
import { buildWhatsAppUrl, SITE_CONFIG } from '@/lib/siteConfig';

interface VendorOnboardingProps {
  vendorPhone: string | null;
  onAddProduct?: () => void;
}

export default function VendorOnboarding({ vendorPhone, onAddProduct }: VendorOnboardingProps) {
  const { t } = useStore();
  const phone = formatGwPhone(vendorPhone ?? '') || t.admin.onboardingPhoneMissing;
  const contactDetails = t.admin.onboardingContactDetails.replace('{phone}', phone);

  return (
    <section className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm sm:p-8">
      <div className="max-w-2xl">
        <h2 className="text-xl font-black text-gray-900">{t.admin.onboardingTitle}</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">{t.admin.onboardingDescription}</p>
      </div>

      <ol className="mt-6 grid gap-4 lg:grid-cols-3">
        <li className="rounded-2xl bg-slate-50 p-5">
          <div className="flex items-center gap-2 text-brand-orange">
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-xs font-black uppercase tracking-wide">{t.admin.onboardingStep} 1</span>
          </div>
          <h3 className="mt-3 font-bold text-gray-900">{t.admin.onboardingContactTitle}</h3>
          <p className="mt-2 text-sm leading-5 text-gray-600">{contactDetails}</p>
        </li>

        <li className="rounded-2xl bg-slate-50 p-5">
          <div className="flex items-center gap-2 text-brand-orange">
            <PackagePlus className="h-5 w-5" />
            <span className="text-xs font-black uppercase tracking-wide">{t.admin.onboardingStep} 2</span>
          </div>
          <h3 className="mt-3 font-bold text-gray-900">{t.admin.onboardingProductTitle}</h3>
          <p className="mt-2 text-sm leading-5 text-gray-600">{t.admin.onboardingProductDetails}</p>
          {onAddProduct ? (
            <button
              type="button"
              onClick={onAddProduct}
              className="mt-4 rounded-lg bg-brand-orange px-3 py-2 text-xs font-bold text-white transition hover:bg-orange-600"
            >
              {t.admin.onboardingAddFirstProduct}
            </button>
          ) : (
            <Link
              href="/admin/products"
              className="mt-4 inline-flex rounded-lg bg-brand-orange px-3 py-2 text-xs font-bold text-white transition hover:bg-orange-600"
            >
              {t.admin.onboardingAddFirstProduct}
            </Link>
          )}
        </li>

        <li className="rounded-2xl bg-slate-50 p-5">
          <div className="flex items-center gap-2 text-brand-orange">
            <MessageCircle className="h-5 w-5" />
            <span className="text-xs font-black uppercase tracking-wide">{t.admin.onboardingStep} 3</span>
          </div>
          <h3 className="mt-3 font-bold text-gray-900">{t.admin.onboardingShareTitle}</h3>
          <p className="mt-2 text-sm leading-5 text-gray-600">{t.admin.onboardingShareDescription}</p>
          <a
            href={buildWhatsAppUrl(t.contact.supportOnWhatsApp)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex text-xs font-bold text-emerald-800 hover:underline"
          >
            {t.admin.onboardingSupportLink} · {SITE_CONFIG.whatsappDisplay}
            {SITE_CONFIG.whatsappOnly ? ` · ${t.contact.whatsappOnly}` : ''}
          </a>
        </li>
      </ol>
    </section>
  );
}
