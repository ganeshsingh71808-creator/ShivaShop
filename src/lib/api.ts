import type {
  AdminOverviewStats,
  Banner,
  CartItem,
  CartQuote,
  Category,
  Coupon,
  CustomerProfile,
  CustomerReview,
  DeliveryArea,
  Order,
  OrderStatus,
  Product,
  PublicStorefrontData,
  RestockRecord,
  SavedAddress,
  StoreSettings,
} from '../shared/types.ts';

// Keep auth tokens strictly in JS memory (never persisted in localStorage)
let customerToken: string | null = null;
let adminToken: string | null = null;

export function setCustomerToken(token: string | null): void {
  customerToken = token;
}

export function getCustomerToken(): string | null {
  return customerToken;
}

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  authMode: 'none' | 'customer' | 'admin' | 'optional-customer' = 'none',
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authMode === 'customer' && customerToken) {
    headers.set('Authorization', `Bearer ${customerToken}`);
  } else if (authMode === 'optional-customer' && customerToken) {
    headers.set('Authorization', `Bearer ${customerToken}`);
  } else if (authMode === 'admin' && adminToken) {
    headers.set('Authorization', `Bearer ${adminToken}`);
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error('Unexpected server response.');
    }
  }
  if (!res.ok) {
    const msg = typeof data.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export const api = {
  // Public
  getStorefront: () => request<PublicStorefrontData>('/api/storefront'),
  checkDelivery: (pin: string, village = '') =>
    request<{
      deliverable: boolean;
      zone: 'Primary' | 'Expansion' | null;
      area: DeliveryArea | null;
      deliveryCharge: number;
      freeDeliveryThreshold: number;
      minOrderAmount: number;
      etaText: string;
      message: string;
    }>(`/api/delivery/check?pin=${encodeURIComponent(pin)}&village=${encodeURIComponent(village)}`),
  quoteCart: (payload: {
    items: CartItem[];
    couponCode?: string;
    pinCode?: string;
    village?: string;
  }) =>
    request<CartQuote>('/api/cart/quote', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  placeOrder: (payload: {
    customerName: string;
    mobile: string;
    addressLine: string;
    village: string;
    landmark?: string;
    pinCode: string;
    orderNotes?: string;
    couponCode?: string;
    items: CartItem[];
  }) =>
    request<{ order: Order }>(
      '/api/orders',
      { method: 'POST', body: JSON.stringify(payload) },
      'optional-customer',
    ),
  trackOrder: (orderId: string, mobile: string) =>
    request<{ order: Order }>('/api/orders/track', {
      method: 'POST',
      body: JSON.stringify({ orderId, mobile }),
    }),
  submitReview: (payload: { orderId: string; mobile?: string; rating: number; comment: string }) =>
    request<{ review: CustomerReview }>(
      '/api/reviews',
      { method: 'POST', body: JSON.stringify(payload) },
      'optional-customer',
    ),

  // Customer Auth
  registerCustomer: (payload: { fullName: string; email: string; mobile: string; password: string }) =>
    request<{ customer: CustomerProfile; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  loginCustomer: (payload: { email: string; password: string }) =>
    request<{ customer: CustomerProfile; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () => request<{ customer: CustomerProfile }>('/api/auth/me', {}, 'customer'),
  updateProfile: (payload: { fullName?: string; mobile?: string }) =>
    request<{ customer: CustomerProfile }>(
      '/api/auth/profile',
      { method: 'PATCH', body: JSON.stringify(payload) },
      'customer',
    ),
  addAddress: (payload: Omit<SavedAddress, 'id'>) =>
    request<{ customer: CustomerProfile }>(
      '/api/auth/addresses',
      { method: 'POST', body: JSON.stringify(payload) },
      'customer',
    ),
  deleteAddress: (id: string) =>
    request<{ customer: CustomerProfile }>(`/api/auth/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'customer'),
  getMyOrders: () => request<{ orders: Order[] }>('/api/my-orders', {}, 'customer'),

  // Admin Auth
  getAdminStatus: () =>
    request<{ hasEnvPasscode: boolean; isClaimed: boolean; adminEmailHint: string | null }>('/api/admin/status'),
  claimAdmin: (payload: { name: string; email: string; password: string }) =>
    request<{ token: string; name: string; email: string }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  loginAdmin: (payload: { email?: string; password: string }) =>
    request<{ token: string; name: string; email: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin Protected
  adminOverview: () => request<AdminOverviewStats>('/api/admin/overview', {}, 'admin'),
  adminOrders: () => request<{ orders: Order[] }>('/api/admin/orders', {}, 'admin'),
  adminUpdateOrder: (
    id: string,
    payload: { status?: OrderStatus; deliveryPerson?: string; paymentCollected?: boolean; note?: string },
  ) =>
    request<{ order: Order }>(
      `/api/admin/orders/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      'admin',
    ),
  adminProducts: () => request<{ products: Product[] }>('/api/admin/products', {}, 'admin'),
  adminCreateProduct: (payload: Partial<Product>) =>
    request<{ product: Product }>(
      '/api/admin/products',
      { method: 'POST', body: JSON.stringify(payload) },
      'admin',
    ),
  adminUpdateProduct: (id: string, payload: Partial<Product>) =>
    request<{ product: Product }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      'admin',
    ),
  adminDeleteProduct: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
  adminCreateCategory: (payload: Partial<Category>) =>
    request<{ category: Category }>(
      '/api/admin/categories',
      { method: 'POST', body: JSON.stringify(payload) },
      'admin',
    ),
  adminUpdateCategory: (id: string, payload: Partial<Category>) =>
    request<{ category: Category }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      'admin',
    ),
  adminDeleteCategory: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
  adminRestocks: () => request<{ restocks: RestockRecord[] }>('/api/admin/restocks', {}, 'admin'),
  adminRecordRestock: (payload: {
    productId: string;
    quantityAdded: number;
    wholesaleUnitCost: number;
    supplierName: string;
    note?: string;
  }) =>
    request<{ restock: RestockRecord; product: Product }>(
      '/api/admin/restocks',
      { method: 'POST', body: JSON.stringify(payload) },
      'admin',
    ),
  adminDeliveryAreas: () => request<{ areas: DeliveryArea[] }>('/api/admin/delivery-areas', {}, 'admin'),
  adminSaveDeliveryArea: (payload: Partial<DeliveryArea>) =>
    request<{ area: DeliveryArea }>(
      '/api/admin/delivery-areas',
      { method: 'POST', body: JSON.stringify(payload) },
      'admin',
    ),
  adminDeleteDeliveryArea: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/delivery-areas/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
  adminCoupons: () => request<{ coupons: Coupon[] }>('/api/admin/coupons', {}, 'admin'),
  adminSaveCoupon: (payload: Partial<Coupon>) =>
    request<{ coupon: Coupon }>(
      '/api/admin/coupons',
      { method: 'POST', body: JSON.stringify(payload) },
      'admin',
    ),
  adminDeleteCoupon: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/coupons/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
  adminBanners: () => request<{ banners: Banner[] }>('/api/admin/banners', {}, 'admin'),
  adminSaveBanner: (payload: Partial<Banner>) =>
    request<{ banner: Banner }>(
      '/api/admin/banners',
      { method: 'POST', body: JSON.stringify(payload) },
      'admin',
    ),
  adminDeleteBanner: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/banners/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
  adminUpdateSettings: (payload: Partial<StoreSettings>) =>
    request<{ settings: StoreSettings }>(
      '/api/admin/settings',
      { method: 'PATCH', body: JSON.stringify(payload) },
      'admin',
    ),
  adminReviews: () => request<{ reviews: CustomerReview[] }>('/api/admin/reviews', {}, 'admin'),
  adminDeleteReview: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' }, 'admin'),
};
