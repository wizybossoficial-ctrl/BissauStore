import { createContext, useContext } from 'react';
import { SITE_CONFIG } from './siteConfig';
import type { Product } from './types';

// Provided by VendorAdminGate once a vendor session has been verified server-side.
export const VendorEmailContext = createContext<string | null>(null);
export const VendorPhoneContext = createContext<string | null>(null);

export function useVendorEmail(): string | null {
  return useContext(VendorEmailContext);
}

export function useVendorPhone(): string | null {
  return useContext(VendorPhoneContext);
}

const normalize = (email: string) => email.trim().toLowerCase();

// Legacy records without an owner belong to the main seller.
export function getProductVendor(product: Product): string {
  return normalize(product.vendorEmail ?? SITE_CONFIG.defaultVendorEmail);
}

export function filterProductsByVendor(products: Product[], vendorEmail: string): Product[] {
  const email = normalize(vendorEmail);
  return products.filter((p) => getProductVendor(p) === email);
}
