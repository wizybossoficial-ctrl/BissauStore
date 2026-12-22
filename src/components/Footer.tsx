'use client';

import Link from 'next/link';
import { Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { SITE_CONFIG, buildWhatsAppUrl } from '@/lib/siteConfig';

export default function Footer() {
  const { t } = useStore();

  return (
    <footer className="bg-stone-900 text-gray-300 border-t border-stone-800 mt-20">
      <div className="h-1.5 w-full flex">
        <div className="w-1/3 bg-brand-red"></div>
        <div className="w-1/3 bg-brand-yellow"></div>
        <div className="w-1/3 bg-brand-green"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-orange to-brand-green flex items-center justify-center text-white font-black text-lg">
                B
              </div>
              <span className="font-bold text-xl text-white">{SITE_CONFIG.storeName}</span>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">
              {t.footer.description}
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider">{t.footer.explore}</h4>
            <Link href="/products" className="block text-xs text-gray-400 hover:text-white transition">{t.footer.products}</Link>
            <Link href="/admin" className="block text-xs text-gray-400 hover:text-white transition">{t.footer.sellerDashboard}</Link>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider">{t.nav.contact}</h4>
            <a
              href={buildWhatsAppUrl(t.contact.catalogInquiry)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-col gap-1 text-xs text-gray-300 hover:text-white transition"
            >
              <span className="inline-flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                WhatsApp: {SITE_CONFIG.whatsappDisplay}
              </span>
              {SITE_CONFIG.whatsappOnly && (
                <span className="ml-6 w-fit rounded-full bg-emerald-900/70 px-2 py-0.5 text-[10px] text-emerald-200">
                  {t.contact.whatsappOnly}
                </span>
              )}
            </a>
            <p className="flex items-center gap-2 text-xs text-gray-400">
              <Mail className="w-3.5 h-3.5" />
              {SITE_CONFIG.supportEmail}
            </p>
          </div>
        </div>

        <div className="border-t border-stone-800 mt-10 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-gray-500 gap-4">
          <p>© {new Date().getFullYear()} {SITE_CONFIG.storeName}. {t.footer.rights}</p>
          <span className="text-emerald-500 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> {t.footer.independentCatalog}
          </span>
        </div>
      </div>
    </footer>
  );
}
