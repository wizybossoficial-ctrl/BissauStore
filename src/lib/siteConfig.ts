import { formatGwPhone, normalizeGwPhone } from './formatters';

const defaultWhatsAppNumber = '245956153464';
const configuredWhatsAppNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
const whatsappNumber = normalizeGwPhone(configuredWhatsAppNumber ?? defaultWhatsAppNumber);

if (!whatsappNumber) {
  throw new Error('NEXT_PUBLIC_WHATSAPP_NUMBER must be a valid Guinea-Bissau WhatsApp number.');
}

export const SITE_CONFIG = {
  storeName: process.env.NEXT_PUBLIC_STORE_NAME || 'BissauStore',
  whatsappNumber,
  whatsappDisplay:
    process.env.NEXT_PUBLIC_WHATSAPP_DISPLAY || formatGwPhone(whatsappNumber),
  whatsappOnly: process.env.NEXT_PUBLIC_WHATSAPP_ONLY !== 'false',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'apoio@bissaustore.gw',
  defaultVendorEmail:
    process.env.NEXT_PUBLIC_DEFAULT_VENDOR_EMAIL || 'vendas@bissaustore.gw',
};

export function buildWhatsAppUrl(message: string, vendorPhone?: string): string {
  const phone = normalizeGwPhone(vendorPhone ?? '') || SITE_CONFIG.whatsappNumber;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
