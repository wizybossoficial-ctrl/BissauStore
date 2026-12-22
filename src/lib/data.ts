import type { Product } from './types';
import { SITE_CONFIG } from './siteConfig';

export const DEFAULT_VENDOR_EMAIL = SITE_CONFIG.defaultVendorEmail;

export const INITIAL_PRODUCTS: Product[] = [];

export const ELECTRONICS_SUBCATEGORIES = [
  { id: 'all', label: 'Todos os Eletrónicos', icon: '⚡' },
  { id: 'phones', label: 'Smartphones & Tablets', icon: '📱' },
  { id: 'computers', label: 'Computadores & Portáteis', icon: '💻' },
  { id: 'tvs', label: 'Smart TVs & Ecrãs', icon: '📺' },
  { id: 'gaming', label: 'Consolas & Gaming', icon: '🎮' },
  { id: 'audio_wearables', label: 'Som & Smartwatches', icon: '🎧' },
];

export const POPULAR_BRANDS: Record<string, string[]> = {
  phones: ['Apple', 'Samsung', 'Tecno', 'Infinix', 'Xiaomi', 'Huawei'],
  computers: ['Apple', 'HP', 'Dell', 'Lenovo', 'ASUS'],
  tvs: ['Samsung', 'LG', 'Sony', 'TCL', 'Hisense'],
  gaming: ['Sony (PlayStation)', 'Microsoft (Xbox)', 'Nintendo'],
  audio_wearables: ['Apple', 'JBL', 'Sony', 'Samsung'],
};
