export type ApiUserRole = 'vendor' | 'admin';

export interface ApiUser {
  email: string;
  role: ApiUserRole;
  storeName: string;
  whatsappPhone: string;
}

export interface ApiProduct {
  id: string;
  vendor_email: string;
  title: string;
  description: string;
  price_xof: number;
  category: string;
  stock: number;
  image_url: string;
  created_at: string;
  whatsapp_phone?: string | null;
}

export interface ApiOrderItem {
  productId: string;
  title: string;
  priceXof: number;
  quantity: number;
  vendorEmail: string;
}

export interface ApiOrder {
  id: string;
  vendorEmail: string;
  buyerName: string;
  buyerPhone: string;
  deliveryZone: string;
  paymentMethod: string;
  items: ApiOrderItem[];
  totalXof: number;
  status: string;
  createdAt: string;
}

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string | undefined, message: string) {
    super(message);
  }
}

async function readError(response: Response): Promise<ApiError> {
  let message = `HTTP ${response.status}`;
  let code: string | undefined;
  try {
    const data = await response.json();
    if (data && typeof data === 'object') {
      if (typeof data.error === 'string') message = data.error;
      if (typeof data.code === 'string') code = data.code;
    }
  } catch {
    // ignore non-JSON error bodies
  }
  return new ApiError(response.status, code, message);
}

export async function apiRequest<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    credentials: 'same-origin',
    cache: 'no-store',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    throw await readError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  getSession: () => apiRequest<{ user: ApiUser | null }>('/api/auth/session'),
  signIn: (email: string, password: string) =>
    apiRequest<{ user: ApiUser }>('/api/auth/sign-in', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  signUp: (payload: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
    role: 'vendor' | 'admin';
    storeName?: string;
    productCategory?: string;
  }) =>
    apiRequest<{ user: ApiUser }>('/api/auth/sign-up', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  signOut: () => apiRequest<{ ok: true }>('/api/auth/sign-out', { method: 'POST' }),
  listProducts: (params?: { vendorEmail?: string; q?: string }) => {
    const search = new URLSearchParams();
    if (params?.vendorEmail) search.set('vendorEmail', params.vendorEmail);
    if (params?.q) search.set('q', params.q);
    const suffix = search.toString() ? `?${search.toString()}` : '';
    return apiRequest<{ products: ApiProduct[] }>(`/api/products${suffix}`);
  },
  createProduct: (payload: {
    id?: string;
    title: string;
    description: string;
    priceXof: number;
    category: string;
    stock: number;
    imageUrl?: string;
  }) =>
    apiRequest<{ product: ApiProduct }>('/api/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProduct: (
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      priceXof: number;
      category: string;
      stock: number;
      imageUrl: string;
    }>
  ) =>
    apiRequest<{ product: ApiProduct }>(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id: string) =>
    apiRequest<{ ok: true }>(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createOrder: (payload: {
    buyerName: string;
    buyerPhone: string;
    deliveryZone: string;
    paymentMethod: 'payment_on_delivery';
    items: Array<{ productId: string; quantity: number }>;
  }) =>
    apiRequest<{ orders: ApiOrder[] }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listOrders: () => apiRequest<{ orders: ApiOrder[] }>('/api/orders'),
};
