'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Product, Language, Category } from '@/lib/types';
import ptTranslations from '@/translations/pt.json';
import enTranslations from '@/translations/en.json';
import frTranslations from '@/translations/fr.json';

interface StoreContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: any;
  products: Product[];
  selectedCategory: Category | 'all';
  setSelectedCategory: (cat: Category | 'all') => void;
  selectedSubCategory: string;
  setSelectedSubCategory: (sub: string) => void;
  selectedBrand: string;
  setSelectedBrand: (brand: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  addProduct: (product: Product) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const retiredDemoProductIds = new Set([
  'prod-1',
  'prod-2',
  'prod-3',
  'prod-4',
  'prod-5',
  'prod-6',
  'prod-7',
  'prod-8',
  'prod-9',
  'prod-iphone-15',
  'prod-tecno-spark20',
  'prod-macbook-air-m2',
  'prod-hp-pavilion-15',
  'prod-ps5-slim',
  'prod-nintendo-switch-oled',
  'prod-lg-smart-55',
  'prod-jbl-charge5',
]);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('pt');
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem('bissau_store_lang') as Language;
      if (savedLang === 'pt' || savedLang === 'en' || savedLang === 'fr') {
        setLanguage(savedLang);
      }

      const savedProducts = localStorage.getItem('bissau_store_products');
      if (savedProducts) {
        const parsed: Product[] = JSON.parse(savedProducts);
        setProducts(parsed.filter((product) => !retiredDemoProductIds.has(product.id)));
      }
    } catch (error) {
      console.error('Error loading saved catalog state', error);
      setProducts([]);
    }
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    if (!isHydrated) return;
    try {
      localStorage.setItem('bissau_store_lang', language);
    } catch (error) {
      console.error('Error saving language preference', error);
    }
  }, [language, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem('bissau_store_products', JSON.stringify(products));
    } catch (error) {
      console.error('Error saving catalog products', error);
    }
  }, [products, isHydrated]);

  const t = language === 'pt' ? ptTranslations : language === 'en' ? enTranslations : frTranslations;

  const addProduct = (product: Product) => {
    const updatedProducts = [product, ...products];
    try {
      localStorage.setItem('bissau_store_products', JSON.stringify(updatedProducts));
    } catch (error) {
      console.error('Error saving catalog products', error);
      throw new Error('catalog-save-failed');
    }
    setProducts(updatedProducts);
  };

  return (
    <StoreContext.Provider
      value={{
        language,
        setLanguage,
        t,
        products,
        selectedCategory,
        setSelectedCategory,
        selectedSubCategory,
        setSelectedSubCategory,
        selectedBrand,
        setSelectedBrand,
        searchQuery,
        setSearchQuery,
        addProduct,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
