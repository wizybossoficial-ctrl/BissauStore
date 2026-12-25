'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Product, Language, Category } from '@/lib/types';
import { api, ApiError, type ApiOrder, type ApiProduct, type ApiUser } from '@/lib/api';
import ptTranslations from '@/translations/pt.json';
import enTranslations from '@/translations/en.json';
import frTranslations from '@/translations/fr.json';

export interface CartItem {
  productId: string;
  vendorEmail: string;
  title: string;
  price: number;
  image: string;
  quantity: number;
  vendorPhone?: string;
}

export interface CreateProductInput {
  title: string;
  description: string;
  price: number;
  category: Category;
  stock: number;
  image?: string;
}

export interface CreateOrderInput {
  buyerName: string;
  buyerPhone: string;
  deliveryZone: string;
  items: Array<{ productId: string; quantity: number }>;
}

interface StoreContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: any;
  products: Product[];
  isCatalogLoading: boolean;
  catalogError: string | null;
  refreshProducts: () => Promise<void>;
  selectedCategory: Category | 'all';
  setSelectedCategory: (cat: Category | 'all') => void;
  selectedSubCategory: string;
  setSelectedSubCategory: (sub: string) => void;
  selectedBrand: string;
  setSelectedBrand: (brand: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  addProduct: (input: CreateProductInput) => Promise<Product>;
  updateProduct: (id: string, input: Partial<CreateProductInput>) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  // Auth (server session)
  user: ApiUser | null;
  isAuthLoading: boolean;
  refreshSession: () => Promise<ApiUser | null>;
  signIn: (email: string, password: string) => Promise<ApiUser>;
  signUp: (payload: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
    role: 'vendor' | 'admin';
    storeName?: string;
    productCategory?: string;
  }) => Promise<ApiUser>;
  signOut: () => Promise<void>;
  // Orders
  createOrder: (input: CreateOrderInput) => Promise<ApiOrder[]>;
  // Cart draft (localStorage only until checkout)
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'bissau_store_cart';

function mapApiProduct(row: ApiProduct): Product {
  const categories: Category[] = ['eletronicos', 'moda', 'alimentacao', 'eletrodomesticos', 'beleza'];
  const category = categories.includes(row.category as Category) ? (row.category as Category) : 'eletronicos';
  const price = Number(row.price_xof);
  const stock = Number(row.stock);
  return {
    id: row.id,
    name: row.title || '(Sem título)',
    nameEn: row.title || '(Untitled)',
    description: row.description || '',
    descriptionEn: row.description || '',
    price,
    category,
    image: row.image_url || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    inStock: stock > 0,
    stockCount: stock,
    vendorEmail: row.vendor_email,
    vendorPhone: row.whatsapp_phone ?? undefined,
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('pt');
  const [products, setProducts] = useState<Product[]>([]);
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isHydrated, setIsHydrated] = useState(false);

  const [user, setUser] = useState<ApiUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);

  const refreshProducts = useCallback(async () => {
    setIsCatalogLoading(true);
    try {
      const data = await api.listProducts();
      setProducts(data.products.map(mapApiProduct));
      setCatalogError(null);
    } catch (error) {
      console.error('Error loading catalog', error);
      setCatalogError(error instanceof Error ? error.message : 'catalog_load_failed');
    } finally {
      setIsCatalogLoading(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const data = await api.getSession();
      setUser(data.user);
      return data.user;
    } catch (error) {
      console.error('Error loading session', error);
      setUser(null);
      return null;
    } finally {
      setIsAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem('bissau_store_lang');
      if (savedLang === 'pt' || savedLang === 'en' || savedLang === 'fr') {
        setLanguage(savedLang);
      }
      // Cart draft only (localStorage). Catalog/auth live on the server.
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed as CartItem[]);
      }
    } catch (error) {
      console.error('Error loading saved state', error);
    }
    setIsHydrated(true);
    void refreshProducts();
    void refreshSession();
  }, [refreshProducts, refreshSession]);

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
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
      console.error('Error saving cart draft', error);
    }
  }, [cart, isHydrated]);

  const t = language === 'pt' ? ptTranslations : language === 'en' ? enTranslations : frTranslations;

  const addProduct = useCallback(async (input: CreateProductInput): Promise<Product> => {
    const data = await api.createProduct({
      title: input.title,
      description: input.description,
      priceXof: Math.round(input.price),
      category: input.category,
      stock: Math.round(input.stock),
      imageUrl: input.image || '',
    });
    const product = mapApiProduct(data.product);
    setProducts((previous) => [product, ...previous.filter((item) => item.id !== product.id)]);
    return product;
  }, []);

  const updateProduct = useCallback(async (id: string, input: Partial<CreateProductInput>): Promise<Product> => {
    const data = await api.updateProduct(id, {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.price !== undefined ? { priceXof: Math.round(input.price) } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.stock !== undefined ? { stock: Math.round(input.stock) } : {}),
      ...(input.image !== undefined ? { imageUrl: input.image } : {}),
    });
    const product = mapApiProduct(data.product);
    setProducts((previous) => previous.map((item) => (item.id === product.id ? product : item)));
    return product;
  }, []);

  const deleteProduct = useCallback(async (id: string): Promise<void> => {
    await api.deleteProduct(id);
    setProducts((previous) => previous.filter((item) => item.id !== id));
    setCart((previous) => previous.filter((item) => item.productId !== id));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const data = await api.signIn(email, password);
    setUser(data.user);
    return data.user;
  }, []);

  const signUp: StoreContextType['signUp'] = useCallback(async (payload) => {
    const data = await api.signUp(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const signOut = useCallback(async () => {
    await api.signOut();
    setUser(null);
    setCart([]);
  }, []);

  const createOrder = useCallback(async (input: CreateOrderInput) => {
    const data = await api.createOrder({
      buyerName: input.buyerName,
      buyerPhone: input.buyerPhone,
      deliveryZone: input.deliveryZone,
      paymentMethod: 'payment_on_delivery',
      items: input.items,
    });
    return data.orders;
  }, []);

  const addToCart = useCallback((product: Product, quantity: number = 1) => {
    setCart((previous) => {
      const existing = previous.find((item) => item.productId === product.id);
      if (existing) {
        return previous.map((item) =>
          item.productId === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [
        ...previous,
        {
          productId: product.id,
          vendorEmail: product.vendorEmail ?? '',
          title: product.name,
          price: product.price,
          image: product.image,
          quantity,
          vendorPhone: product.vendorPhone,
        },
      ];
    });
  }, []);

  const updateCartQuantity = useCallback((productId: string, quantity: number) => {
    setCart((previous) =>
      quantity <= 0
        ? previous.filter((item) => item.productId !== productId)
        : previous.map((item) => (item.productId === productId ? { ...item, quantity } : item))
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((previous) => previous.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

  return (
    <StoreContext.Provider
      value={{
        language,
        setLanguage,
        t,
        products,
        isCatalogLoading,
        catalogError,
        refreshProducts,
        selectedCategory,
        setSelectedCategory,
        selectedSubCategory,
        setSelectedSubCategory,
        selectedBrand,
        setSelectedBrand,
        searchQuery,
        setSearchQuery,
        addProduct,
        updateProduct,
        deleteProduct,
        user,
        isAuthLoading,
        refreshSession,
        signIn,
        signUp,
        signOut,
        createOrder,
        cart,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartTotal,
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

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
