import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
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
  OrderItem,
  OrderStatus,
  Product,
  PublicStorefrontData,
  RestockRecord,
  SavedAddress,
  StoreSettings,
} from '../shared/types.ts';
import {
  createInitialProducts,
  initialBanners,
  initialCategories,
  initialCoupons,
  initialDeliveryAreas,
  initialReviews,
  initialSettings,
} from './seedData.ts';

interface StoredCustomer {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  passwordHash: string;
  addresses: SavedAddress[];
  createdAt: string;
}

interface StoredAdmin {
  email: string;
  name: string;
  passwordHash: string;
  claimedAt: string;
}

interface StoreData {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  deliveryAreas: DeliveryArea[];
  coupons: Coupon[];
  banners: Banner[];
  customers: StoredCustomer[];
  orders: Order[];
  restocks: RestockRecord[];
  reviews: CustomerReview[];
  admin: StoredAdmin | null;
}

export interface SessionPayload {
  sub: string;
  role: 'customer' | 'admin';
  email: string;
  name: string;
  exp: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'shiva-shop-store.json');

// Session signing secret from env or secure in-memory random fallback.
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function createSeedStore(): StoreData {
  return {
    settings: { ...initialSettings },
    categories: [...initialCategories],
    products: createInitialProducts(),
    deliveryAreas: [...initialDeliveryAreas],
    coupons: [...initialCoupons],
    banners: [...initialBanners],
    customers: [],
    orders: [],
    restocks: [],
    reviews: [...initialReviews],
    admin: null,
  };
}

let store: StoreData = loadStore();

function loadStore(): StoreData {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.categories)) {
        return {
          settings: { ...initialSettings, ...(parsed.settings ?? {}) },
          categories: parsed.categories,
          products: parsed.products,
          deliveryAreas: Array.isArray(parsed.deliveryAreas) ? parsed.deliveryAreas : [...initialDeliveryAreas],
          coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [...initialCoupons],
          banners: Array.isArray(parsed.banners) ? parsed.banners : [...initialBanners],
          customers: Array.isArray(parsed.customers) ? parsed.customers : [],
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          restocks: Array.isArray(parsed.restocks) ? parsed.restocks : [],
          reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
          admin: parsed.admin ?? null,
        };
      }
    }
  } catch (err) {
    console.error('Failed to read store file, initializing fresh store:', err);
  }
  const fresh = createSeedStore();
  persistStore(fresh);
  return fresh;
}

function persistStore(data: StoreData = store): void {
  try {
    ensureDataDir();
    const tmpFile = `${DATA_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error('Failed to persist store file:', err);
  }
}

// --- Password & Token Security Helpers ---

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    if (parsed.role !== 'admin' && parsed.role !== 'customer') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function sanitizeImageUrl(url: string | undefined, fallback: string): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/src/assets/images/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // invalid URL
  }
  return fallback;
}

function normalizePin(pin: string): string {
  return pin.replace(/\D/g, '').slice(0, 6);
}

function normalizeMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toCustomerProfile(c: StoredCustomer): CustomerProfile {
  return {
    id: c.id,
    fullName: c.fullName,
    email: c.email,
    mobile: c.mobile,
    addresses: c.addresses,
    createdAt: c.createdAt,
  };
}

// --- Public Storefront ---

export function getPublicStorefront(): PublicStorefrontData {
  return {
    settings: { ...store.settings },
    categories: [...store.categories].sort((a, b) => a.sortOrder - b.sortOrder),
    products: [...store.products],
    deliveryAreas: [...store.deliveryAreas],
    coupons: store.coupons.filter((c) => c.isActive),
    banners: [...store.banners].filter((b) => b.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    reviews: [...store.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

export function checkDeliveryArea(pinCodeRaw: string, villageRaw?: string) {
  const pin = normalizePin(pinCodeRaw);
  const village = (villageRaw ?? '').trim().toLowerCase();

  const matchingAreas = store.deliveryAreas.filter((area) => {
    const pinMatch = pin.length === 6 && area.pinCode === pin;
    const nameMatch = village.length > 0 && area.name.toLowerCase().includes(village);
    return pinMatch || nameMatch;
  });

  const activeArea = matchingAreas.find((a) => a.isActive);
  if (activeArea) {
    return {
      deliverable: true,
      zone: activeArea.zone,
      area: activeArea,
      deliveryCharge: activeArea.deliveryChargeOverride ?? store.settings.defaultDeliveryCharge,
      freeDeliveryThreshold: store.settings.freeDeliveryThreshold,
      minOrderAmount: store.settings.minOrderAmount,
      etaText: activeArea.etaText || store.settings.estimatedDeliveryTime,
      message: `We deliver to ${activeArea.name} (${activeArea.pinCode}).`,
    };
  }

  const expansionArea = matchingAreas.find((a) => !a.isActive && a.zone === 'Expansion');
  if (expansionArea) {
    return {
      deliverable: false,
      zone: 'Expansion' as const,
      area: expansionArea,
      deliveryCharge: store.settings.defaultDeliveryCharge,
      freeDeliveryThreshold: store.settings.freeDeliveryThreshold,
      minOrderAmount: store.settings.minOrderAmount,
      etaText: expansionArea.etaText,
      message: `${expansionArea.name} is in our upcoming Muzaffarpur expansion plan and is not active yet.`,
    };
  }

  return {
    deliverable: false,
    zone: null,
    area: null,
    deliveryCharge: store.settings.defaultDeliveryCharge,
    freeDeliveryThreshold: store.settings.freeDeliveryThreshold,
    minOrderAmount: store.settings.minOrderAmount,
    etaText: store.settings.estimatedDeliveryTime,
    message:
      pin.length === 6
        ? `Delivery is currently not active for PIN ${pin}. We presently serve Ambara Chowk & nearby villages (843127).`
        : 'Enter a valid 6-digit PIN code to verify delivery availability.',
  };
}

// --- Authoritative Cart Quote & Order Calculation ---

export function calculateCartQuote(
  cartItems: CartItem[],
  couponCodeRaw?: string,
  pinCodeRaw?: string,
  villageRaw?: string,
): CartQuote {
  const quoteItems: CartQuote['items'] = [];
  let subtotal = 0;
  let hasStockIssues = false;

  const aggregated = new Map<string, number>();
  for (const raw of cartItems) {
    if (!raw || typeof raw.productId !== 'string') continue;
    const qty = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(qty) || qty <= 0) continue;
    const capped = Math.min(qty, 99);
    aggregated.set(raw.productId, Math.min(99, (aggregated.get(raw.productId) ?? 0) + capped));
  }

  for (const [productId, quantity] of aggregated.entries()) {
    const product = store.products.find((p) => p.id === productId);
    if (!product) {
      hasStockIssues = true;
      quoteItems.push({
        productId,
        name: 'Unavailable item',
        brand: '',
        weight: '',
        unitPrice: 0,
        quantity,
        lineTotal: 0,
        stock: 0,
        isAvailable: false,
        image: '',
        error: 'Product is no longer available.',
      });
      continue;
    }

    let error: string | undefined;
    if (!product.isAvailable || product.stock <= 0) {
      error = 'Out of stock';
      hasStockIssues = true;
    } else if (quantity > product.stock) {
      error = `Only ${product.stock} left in stock`;
      hasStockIssues = true;
    }

    const lineTotal = product.price * quantity;
    subtotal += lineTotal;
    quoteItems.push({
      productId: product.id,
      name: product.name,
      brand: product.brand,
      weight: product.weight,
      unitPrice: product.price,
      originalPrice: product.originalPrice,
      quantity,
      lineTotal,
      stock: product.stock,
      isAvailable: product.isAvailable && product.stock > 0,
      image: product.image,
      error,
    });
  }

  subtotal = Math.round(subtotal);

  // Coupon calculation (server authoritative)
  let discountAmount = 0;
  let appliedCoupon: CartQuote['appliedCoupon'];
  let couponError: string | undefined;
  const code = (couponCodeRaw ?? '').trim().toUpperCase();
  if (code) {
    const coupon = store.coupons.find((c) => c.code.toUpperCase() === code && c.isActive);
    if (!coupon) {
      couponError = 'Coupon code is invalid or inactive.';
    } else if (subtotal < coupon.minOrderAmount) {
      couponError = `Minimum order of ₹${coupon.minOrderAmount} required for ${coupon.code}.`;
    } else {
      if (coupon.discountType === 'flat') {
        discountAmount = Math.min(subtotal, Math.round(coupon.discountValue));
      } else {
        let computed = Math.round((subtotal * coupon.discountValue) / 100);
        if (coupon.maxDiscount && coupon.maxDiscount > 0) {
          computed = Math.min(computed, Math.round(coupon.maxDiscount));
        }
        discountAmount = Math.min(subtotal, computed);
      }
      appliedCoupon = {
        code: coupon.code,
        title: coupon.title,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      };
    }
  }

  const netBeforeDelivery = Math.max(0, subtotal - discountAmount);

  // Delivery check
  let deliveryEligible = true;
  let deliveryMessage: string | undefined;
  let baseDeliveryCharge = store.settings.defaultDeliveryCharge;
  let estimatedDelivery = store.settings.estimatedDeliveryTime;

  if (pinCodeRaw && pinCodeRaw.trim().length > 0) {
    const areaCheck = checkDeliveryArea(pinCodeRaw, villageRaw);
    deliveryEligible = areaCheck.deliverable;
    deliveryMessage = areaCheck.message;
    baseDeliveryCharge = areaCheck.deliveryCharge;
    estimatedDelivery = areaCheck.etaText;
  }

  const qualifiesFree =
    subtotal > 0 && netBeforeDelivery >= store.settings.freeDeliveryThreshold;
  const deliveryCharge = subtotal === 0 || qualifiesFree ? 0 : baseDeliveryCharge;
  const amountForFreeDelivery = Math.max(
    0,
    store.settings.freeDeliveryThreshold - netBeforeDelivery,
  );
  const meetsMinimumOrder = subtotal >= store.settings.minOrderAmount;
  const totalAmount = netBeforeDelivery + deliveryCharge;

  return {
    items: quoteItems,
    subtotal,
    discountAmount,
    appliedCoupon,
    couponError,
    deliveryCharge,
    freeDeliveryThreshold: store.settings.freeDeliveryThreshold,
    amountForFreeDelivery,
    minOrderAmount: store.settings.minOrderAmount,
    meetsMinimumOrder,
    deliveryEligible,
    deliveryMessage,
    estimatedDelivery,
    totalAmount,
    hasStockIssues,
  };
}

// --- Customer Auth & Profile ---

export function registerCustomer(input: {
  fullName: string;
  email: string;
  mobile: string;
  password: string;
}): { customer: CustomerProfile; token: string } {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const mobile = normalizeMobile(input.mobile);
  const password = input.password;

  if (fullName.length < 2) throw new Error('Please enter your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
  if (!/^[6-9]\d{9}$/.test(mobile)) throw new Error('Please enter a valid 10-digit Indian mobile number.');
  if (password.length < 6) throw new Error('Password must be at least 6 characters long.');

  if (store.customers.some((c) => c.email === email)) {
    throw new Error('An account with this email already exists.');
  }

  const newCustomer: StoredCustomer = {
    id: `cust-${crypto.randomBytes(6).toString('hex')}`,
    fullName,
    email,
    mobile,
    passwordHash: hashPassword(password),
    addresses: [],
    createdAt: new Date().toISOString(),
  };

  store.customers.push(newCustomer);
  persistStore();

  const token = signSessionToken({
    sub: newCustomer.id,
    role: 'customer',
    email: newCustomer.email,
    name: newCustomer.fullName,
  });

  return { customer: toCustomerProfile(newCustomer), token };
}

export function loginCustomer(emailRaw: string, password: string): { customer: CustomerProfile; token: string } {
  const email = emailRaw.trim().toLowerCase();
  const customer = store.customers.find((c) => c.email === email);
  if (!customer || !verifyPassword(password, customer.passwordHash)) {
    throw new Error('Invalid email or password.');
  }
  const token = signSessionToken({
    sub: customer.id,
    role: 'customer',
    email: customer.email,
    name: customer.fullName,
  });
  return { customer: toCustomerProfile(customer), token };
}

export function getCustomerById(customerId: string): CustomerProfile | null {
  const c = store.customers.find((u) => u.id === customerId);
  return c ? toCustomerProfile(c) : null;
}

export function updateCustomerProfile(
  customerId: string,
  input: { fullName?: string; mobile?: string },
): CustomerProfile {
  const c = store.customers.find((u) => u.id === customerId);
  if (!c) throw new Error('Customer account not found.');
  if (typeof input.fullName === 'string' && input.fullName.trim().length >= 2) {
    c.fullName = input.fullName.trim();
  }
  if (typeof input.mobile === 'string') {
    const mobile = normalizeMobile(input.mobile);
    if (!/^[6-9]\d{9}$/.test(mobile)) throw new Error('Please enter a valid 10-digit Indian mobile number.');
    c.mobile = mobile;
  }
  persistStore();
  return toCustomerProfile(c);
}

export function addCustomerAddress(customerId: string, input: Omit<SavedAddress, 'id'>): CustomerProfile {
  const c = store.customers.find((u) => u.id === customerId);
  if (!c) throw new Error('Customer account not found.');
  const pin = normalizePin(input.pinCode);
  const mobile = normalizeMobile(input.mobile);
  if (input.fullName.trim().length < 2) throw new Error('Full name is required.');
  if (!/^[6-9]\d{9}$/.test(mobile)) throw new Error('Enter a valid 10-digit mobile number.');
  if (input.addressLine.trim().length < 5) throw new Error('Enter a complete delivery address.');
  if (pin.length !== 6) throw new Error('Enter a valid 6-digit PIN code.');

  const addr: SavedAddress = {
    id: `addr-${crypto.randomBytes(4).toString('hex')}`,
    label: input.label.trim() || 'Home',
    fullName: input.fullName.trim(),
    mobile,
    addressLine: input.addressLine.trim(),
    village: input.village.trim() || 'Ambara Chowk',
    landmark: input.landmark.trim(),
    pinCode: pin,
    isDefault: input.isDefault || c.addresses.length === 0,
  };
  if (addr.isDefault) {
    c.addresses.forEach((a) => {
      a.isDefault = false;
    });
  }
  c.addresses.push(addr);
  persistStore();
  return toCustomerProfile(c);
}

export function deleteCustomerAddress(customerId: string, addressId: string): CustomerProfile {
  const c = store.customers.find((u) => u.id === customerId);
  if (!c) throw new Error('Customer account not found.');
  c.addresses = c.addresses.filter((a) => a.id !== addressId);
  if (c.addresses.length > 0 && !c.addresses.some((a) => a.isDefault)) {
    c.addresses[0].isDefault = true;
  }
  persistStore();
  return toCustomerProfile(c);
}

// --- Orders ---

function generateOrderId(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SS-${y}${m}${day}-${rand}`;
}

export function placeOrder(
  input: {
    customerName: string;
    mobile: string;
    addressLine: string;
    village: string;
    landmark?: string;
    pinCode: string;
    orderNotes?: string;
    couponCode?: string;
    items: CartItem[];
  },
  customerId?: string,
): Order {
  if (!store.settings.codEnabled) {
    throw new Error('Cash on Delivery is temporarily paused by the store.');
  }

  const customerName = (input.customerName ?? '').trim();
  const mobile = normalizeMobile(input.mobile ?? '');
  const addressLine = (input.addressLine ?? '').trim();
  const village = (input.village ?? '').trim();
  const landmark = (input.landmark ?? '').trim();
  const pinCode = normalizePin(input.pinCode ?? '');
  const orderNotes = (input.orderNotes ?? '').trim().slice(0, 400);

  if (customerName.length < 2) throw new Error('Please enter your full name.');
  if (!/^[6-9]\d{9}$/.test(mobile)) throw new Error('Please enter a valid 10-digit Indian mobile number.');
  if (addressLine.length < 5) throw new Error('Please enter a complete delivery address.');
  if (village.length < 2) throw new Error('Please enter your village or locality.');
  if (pinCode.length !== 6) throw new Error('Please enter a valid 6-digit PIN code.');
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const quote = calculateCartQuote(input.items, input.couponCode, pinCode, village);
  if (quote.items.length === 0) throw new Error('Your cart has no valid items.');
  if (quote.hasStockIssues) {
    const firstIssue = quote.items.find((i) => i.error);
    throw new Error(
      firstIssue
        ? `${firstIssue.name}: ${firstIssue.error}`
        : 'Some items in your cart are out of stock or exceed available quantity.',
    );
  }
  if (!quote.deliveryEligible) {
    throw new Error(quote.deliveryMessage || 'Delivery is not available at this PIN code yet.');
  }
  if (!quote.meetsMinimumOrder) {
    throw new Error(`Minimum order amount is ₹${quote.minOrderAmount}. Please add more items.`);
  }
  if (input.couponCode && input.couponCode.trim() && quote.couponError) {
    throw new Error(quote.couponError);
  }

  // Atomically decrement product stock using authoritative server records
  const orderItems: OrderItem[] = [];
  for (const qi of quote.items) {
    const product = store.products.find((p) => p.id === qi.productId);
    if (!product || product.stock < qi.quantity) {
      throw new Error(`Insufficient stock for ${qi.name}.`);
    }
    product.stock -= qi.quantity;
    if (product.stock === 0) {
      product.isAvailable = false;
    }
    product.updatedAt = new Date().toISOString();

    orderItems.push({
      productId: product.id,
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      weight: product.weight,
      unitPrice: product.price,
      quantity: qi.quantity,
      lineTotal: product.price * qi.quantity,
      image: product.image,
    });
  }

  const now = new Date().toISOString();
  const order: Order = {
    id: generateOrderId(),
    customerId,
    customerName,
    mobile,
    addressLine,
    village,
    landmark,
    pinCode,
    orderNotes,
    items: orderItems,
    subtotal: quote.subtotal,
    discountAmount: quote.discountAmount,
    couponCode: quote.appliedCoupon?.code,
    deliveryCharge: quote.deliveryCharge,
    totalAmount: quote.totalAmount,
    paymentMethod: 'Cash on Delivery',
    paymentCollected: false,
    status: 'Pending',
    estimatedDelivery: quote.estimatedDelivery,
    createdAt: now,
    updatedAt: now,
    statusHistory: [
      {
        status: 'Pending',
        timestamp: now,
        note: 'Order received. Awaiting confirmation from SHIVA SHOP.',
      },
    ],
  };

  store.orders.unshift(order);
  persistStore();
  return order;
}

export function getOrdersForCustomer(customerId: string): Order[] {
  return store.orders
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function trackOrderByIdAndMobile(orderIdRaw: string, mobileRaw: string): Order | null {
  const orderId = orderIdRaw.trim().toUpperCase();
  const mobile = normalizeMobile(mobileRaw);
  const order = store.orders.find(
    (o) => o.id.toUpperCase() === orderId && normalizeMobile(o.mobile) === mobile,
  );
  return order ?? null;
}

// --- Customer Reviews (Strict anti-fake verification) ---

export function submitReview(
  input: { orderId: string; mobile?: string; rating: number; comment: string },
  customerId?: string,
): CustomerReview {
  const orderId = input.orderId.trim().toUpperCase();
  const rating = Math.round(Number(input.rating));
  const comment = input.comment.trim();
  if (!orderId) throw new Error('Order ID is required.');
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new Error('Rating must be between 1 and 5.');
  }
  if (comment.length < 10) {
    throw new Error('Please write at least 10 characters sharing your honest experience.');
  }
  const order = store.orders.find((o) => o.id.toUpperCase() === orderId);
  if (!order) {
    throw new Error('Order not found. Reviews can only be submitted for real orders.');
  }
  const authorized =
    (customerId && order.customerId === customerId) ||
    (input.mobile && normalizeMobile(input.mobile) === normalizeMobile(order.mobile));
  if (!authorized) {
    throw new Error('Please verify with the mobile number used for this order.');
  }
  if (order.status !== 'Delivered') {
    throw new Error('Reviews can be posted after your order is delivered.');
  }
  if (store.reviews.some((r) => r.orderId.toUpperCase() === orderId)) {
    throw new Error('A review has already been submitted for this order.');
  }

  const review: CustomerReview = {
    id: `rev-${crypto.randomBytes(5).toString('hex')}`,
    orderId: order.id,
    customerName: order.customerName,
    village: order.village,
    rating,
    comment: comment.slice(0, 600),
    isVerifiedPurchase: true,
    createdAt: new Date().toISOString(),
  };

  store.reviews.unshift(review);
  persistStore();
  return review;
}

// --- Admin Authentication (supports env ADMIN_PASSCODE + first-run owner claim) ---

export function getAdminAuthStatus(): {
  hasEnvPasscode: boolean;
  isClaimed: boolean;
  adminEmailHint: string | null;
} {
  const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  return {
    hasEnvPasscode,
    isClaimed: Boolean(store.admin),
    adminEmailHint: store.admin ? store.admin.email : null,
  };
}

export function claimFirstRunAdmin(input: {
  name: string;
  email: string;
  password: string;
}): { token: string; name: string; email: string } {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    throw new Error('Admin passcode is already configured via environment settings.');
  }
  if (store.admin) {
    throw new Error('Owner admin account has already been set up. Please sign in.');
  }
  const name = input.name.trim() || 'Shivam';
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid owner email address.');
  }
  if (password.length < 8) {
    throw new Error('Choose a strong password of at least 8 characters.');
  }
  store.admin = {
    name,
    email,
    passwordHash: hashPassword(password),
    claimedAt: new Date().toISOString(),
  };
  persistStore();

  const token = signSessionToken({
    sub: 'admin-owner',
    role: 'admin',
    email,
    name,
  });
  return { token, name, email };
}

export function loginAdmin(input: { email?: string; password: string }): {
  token: string;
  name: string;
  email: string;
} {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const provided = Buffer.from(input.password ?? '');
    const expected = Buffer.from(envPass);
    if (provided.length === expected.length && crypto.timingSafeEqual(provided, expected)) {
      const name = store.settings.ownerName || 'Shivam';
      const email = (input.email?.trim() || store.admin?.email || 'owner@shivashop.local').toLowerCase();
      const token = signSessionToken({
        sub: 'admin-owner',
        role: 'admin',
        email,
        name,
      });
      return { token, name, email };
    }
    throw new Error('Invalid administrator passcode.');
  }

  if (!store.admin) {
    throw new Error('No owner account is set up yet. Complete first-run setup first.');
  }
  const email = (input.email ?? '').trim().toLowerCase();
  if (email !== store.admin.email || !verifyPassword(input.password ?? '', store.admin.passwordHash)) {
    throw new Error('Invalid admin email or password.');
  }
  const token = signSessionToken({
    sub: 'admin-owner',
    role: 'admin',
    email: store.admin.email,
    name: store.admin.name,
  });
  return { token, name: store.admin.name, email: store.admin.email };
}

// --- Admin Overview & CRUD ---

export function getAdminOverview(): AdminOverviewStats {
  const totalOrders = store.orders.length;
  const pendingOrders = store.orders.filter((o) => o.status === 'Pending' || o.status === 'Confirmed').length;
  const activeDeliveryOrders = store.orders.filter(
    (o) => o.status === 'Packed' || o.status === 'Out for Delivery',
  ).length;
  const completedOrders = store.orders.filter((o) => o.status === 'Delivered').length;
  const cancelledOrders = store.orders.filter((o) => o.status === 'Cancelled').length;
  const totalSales = store.orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const lowStockProducts = store.products.filter(
    (p) => p.stock > 0 && p.stock <= p.lowStockThreshold,
  );
  const outOfStockProducts = store.products.filter((p) => p.stock <= 0 || !p.isAvailable);
  const totalRestockSpend = store.restocks.reduce((sum, r) => sum + r.totalCost, 0);

  return {
    totalOrders,
    pendingOrders,
    activeDeliveryOrders,
    completedOrders,
    cancelledOrders,
    totalSales,
    totalProducts: store.products.length,
    lowStockProducts,
    outOfStockProducts,
    totalCustomers: store.customers.length,
    recentOrders: store.orders.slice(0, 10),
    totalRestockSpend,
  };
}

export function getAllAdminOrders(): Order[] {
  return [...store.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Packed',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export function updateOrderAdmin(
  orderId: string,
  input: {
    status?: OrderStatus;
    deliveryPerson?: string;
    paymentCollected?: boolean;
    note?: string;
  },
): Order {
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('Order not found.');

  const prevStatus = order.status;
  if (input.status) {
    if (!VALID_ORDER_STATUSES.includes(input.status)) {
      throw new Error('Invalid order status.');
    }
    if (prevStatus !== input.status) {
      // Restore stock automatically when transitioning into Cancelled from a non-cancelled state
      if (input.status === 'Cancelled' && prevStatus !== 'Cancelled') {
        for (const item of order.items) {
          const p = store.products.find((prod) => prod.id === item.productId);
          if (p) {
            p.stock += item.quantity;
            if (p.stock > 0) p.isAvailable = true;
            p.updatedAt = new Date().toISOString();
          }
        }
      }
      order.status = input.status;
      order.statusHistory.push({
        status: input.status,
        timestamp: new Date().toISOString(),
        note: input.note?.trim() || undefined,
      });
    }
  }
  if (typeof input.deliveryPerson === 'string') {
    order.deliveryPerson = input.deliveryPerson.trim() || undefined;
  }
  if (typeof input.paymentCollected === 'boolean') {
    order.paymentCollected = input.paymentCollected;
  }
  order.updatedAt = new Date().toISOString();
  persistStore();
  return order;
}

export function getAllAdminProducts(): Product[] {
  return [...store.products];
}

export function createProductAdmin(input: Partial<Product>): Product {
  const name = (input.name ?? '').trim();
  const categoryId = (input.categoryId ?? '').trim();
  const brand = (input.brand ?? '').trim();
  const weight = (input.weight ?? '').trim();
  const price = Math.round(Number(input.price));
  const stock = Math.max(0, Math.floor(Number(input.stock ?? 0)));

  if (!name) throw new Error('Product name is required.');
  if (!store.categories.some((c) => c.id === categoryId)) throw new Error('Valid category is required.');
  if (!Number.isFinite(price) || price <= 0) throw new Error('Price must be greater than zero.');

  const cat = store.categories.find((c) => c.id === categoryId)!;
  const originalPrice =
    input.originalPrice && Number(input.originalPrice) > price
      ? Math.round(Number(input.originalPrice))
      : undefined;

  const now = new Date().toISOString();
  const product: Product = {
    id: `prod-${crypto.randomBytes(4).toString('hex')}`,
    sku: (input.sku ?? '').trim() || `SS-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    name,
    categoryId,
    brand: brand || 'SHIVA SHOP',
    weight: weight || '1 Unit',
    price,
    originalPrice,
    stock,
    lowStockThreshold: Math.max(1, Math.floor(Number(input.lowStockThreshold ?? 8))),
    description: (input.description ?? '').trim() || `${name} available for local delivery.`,
    image: sanitizeImageUrl(input.image, cat.image),
    isAvailable: input.isAvailable !== undefined ? Boolean(input.isAvailable) && stock > 0 : stock > 0,
    isBestSeller: Boolean(input.isBestSeller),
    isNewArrival: Boolean(input.isNewArrival),
    isRecommended: Boolean(input.isRecommended),
    isFeaturedOffer: Boolean(input.isFeaturedOffer),
    isSample: Boolean(input.isSample),
    createdAt: now,
    updatedAt: now,
  };

  store.products.unshift(product);
  persistStore();
  return product;
}

export function updateProductAdmin(id: string, input: Partial<Product>): Product {
  const product = store.products.find((p) => p.id === id);
  if (!product) throw new Error('Product not found.');

  if (typeof input.name === 'string' && input.name.trim()) product.name = input.name.trim();
  if (typeof input.sku === 'string' && input.sku.trim()) product.sku = input.sku.trim();
  if (typeof input.categoryId === 'string' && store.categories.some((c) => c.id === input.categoryId)) {
    product.categoryId = input.categoryId;
  }
  if (typeof input.brand === 'string' && input.brand.trim()) product.brand = input.brand.trim();
  if (typeof input.weight === 'string' && input.weight.trim()) product.weight = input.weight.trim();
  if (input.price !== undefined) {
    const price = Math.round(Number(input.price));
    if (!Number.isFinite(price) || price <= 0) throw new Error('Price must be greater than zero.');
    product.price = price;
  }
  if (input.originalPrice !== undefined) {
    const op = Number(input.originalPrice);
    product.originalPrice = Number.isFinite(op) && op > product.price ? Math.round(op) : undefined;
  }
  if (input.stock !== undefined) {
    product.stock = Math.max(0, Math.floor(Number(input.stock)));
  }
  if (input.lowStockThreshold !== undefined) {
    product.lowStockThreshold = Math.max(1, Math.floor(Number(input.lowStockThreshold)));
  }
  if (typeof input.description === 'string') product.description = input.description.trim();
  if (typeof input.image === 'string') {
    product.image = sanitizeImageUrl(input.image, product.image);
  }
  if (typeof input.isAvailable === 'boolean') {
    product.isAvailable = input.isAvailable && product.stock > 0;
  } else if (product.stock === 0) {
    product.isAvailable = false;
  }
  if (typeof input.isBestSeller === 'boolean') product.isBestSeller = input.isBestSeller;
  if (typeof input.isNewArrival === 'boolean') product.isNewArrival = input.isNewArrival;
  if (typeof input.isRecommended === 'boolean') product.isRecommended = input.isRecommended;
  if (typeof input.isFeaturedOffer === 'boolean') product.isFeaturedOffer = input.isFeaturedOffer;
  if (typeof input.isSample === 'boolean') product.isSample = input.isSample;
  product.updatedAt = new Date().toISOString();

  persistStore();
  return product;
}

export function deleteProductAdmin(id: string): void {
  const idx = store.products.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error('Product not found.');
  store.products.splice(idx, 1);
  persistStore();
}

// Categories CRUD
export function createCategoryAdmin(input: Partial<Category>): Category {
  const name = (input.name ?? '').trim();
  if (!name) throw new Error('Category name is required.');
  const fallbackImg = store.categories[0]?.image ?? '/src/assets/images/cat_grains_atta_1798476053503.jpg';
  const category: Category = {
    id: `cat-${slugify(name)}-${crypto.randomBytes(2).toString('hex')}`,
    name,
    slug: slugify(name),
    description: (input.description ?? '').trim() || `${name} essentials.`,
    image: sanitizeImageUrl(input.image, fallbackImg),
    iconKey: (input.iconKey ?? 'package').trim(),
    sortOrder: store.categories.length + 1,
  };
  store.categories.push(category);
  persistStore();
  return category;
}

export function updateCategoryAdmin(id: string, input: Partial<Category>): Category {
  const cat = store.categories.find((c) => c.id === id);
  if (!cat) throw new Error('Category not found.');
  if (typeof input.name === 'string' && input.name.trim()) {
    cat.name = input.name.trim();
    cat.slug = slugify(cat.name);
  }
  if (typeof input.description === 'string') cat.description = input.description.trim();
  if (typeof input.image === 'string') cat.image = sanitizeImageUrl(input.image, cat.image);
  if (typeof input.sortOrder === 'number') cat.sortOrder = input.sortOrder;
  persistStore();
  return cat;
}

export function deleteCategoryAdmin(id: string): void {
  if (store.products.some((p) => p.categoryId === id)) {
    throw new Error('Cannot delete a category that still has products assigned to it.');
  }
  store.categories = store.categories.filter((c) => c.id !== id);
  persistStore();
}

// Restocks Ledger
export function getRestocksAdmin(): RestockRecord[] {
  return [...store.restocks].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

export function recordRestockAdmin(input: {
  productId: string;
  quantityAdded: number;
  wholesaleUnitCost: number;
  supplierName: string;
  note?: string;
}): { restock: RestockRecord; product: Product } {
  const product = store.products.find((p) => p.id === input.productId);
  if (!product) throw new Error('Product not found.');
  const qty = Math.floor(Number(input.quantityAdded));
  const unitCost = Number(input.wholesaleUnitCost);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error('Quantity added must be positive.');
  if (!Number.isFinite(unitCost) || unitCost < 0) throw new Error('Wholesale cost must be zero or positive.');

  product.stock += qty;
  product.isAvailable = true;
  product.updatedAt = new Date().toISOString();

  const restock: RestockRecord = {
    id: `rst-${crypto.randomBytes(4).toString('hex')}`,
    productId: product.id,
    productName: `${product.name} (${product.weight})`,
    quantityAdded: qty,
    wholesaleUnitCost: Math.round(unitCost * 100) / 100,
    totalCost: Math.round(qty * unitCost * 100) / 100,
    supplierName: input.supplierName.trim() || 'Local Wholesale Mandi',
    note: (input.note ?? '').trim(),
    recordedAt: new Date().toISOString(),
  };

  store.restocks.unshift(restock);
  persistStore();
  return { restock, product };
}

// Delivery Areas
export function getDeliveryAreasAdmin(): DeliveryArea[] {
  return [...store.deliveryAreas];
}

export function upsertDeliveryAreaAdmin(input: Partial<DeliveryArea>): DeliveryArea {
  const name = (input.name ?? '').trim();
  const pinCode = normalizePin(input.pinCode ?? '');
  if (!name) throw new Error('Area / village name is required.');
  if (pinCode.length !== 6) throw new Error('Valid 6-digit PIN code is required.');

  if (input.id) {
    const existing = store.deliveryAreas.find((a) => a.id === input.id);
    if (!existing) throw new Error('Delivery area not found.');
    existing.name = name;
    existing.pinCode = pinCode;
    existing.zone = input.zone === 'Expansion' ? 'Expansion' : 'Primary';
    existing.isActive = Boolean(input.isActive);
    existing.etaText = (input.etaText ?? '').trim() || store.settings.estimatedDeliveryTime;
    existing.deliveryChargeOverride =
      input.deliveryChargeOverride !== undefined && Number(input.deliveryChargeOverride) >= 0
        ? Math.round(Number(input.deliveryChargeOverride))
        : undefined;
    persistStore();
    return existing;
  }

  const area: DeliveryArea = {
    id: `area-${crypto.randomBytes(4).toString('hex')}`,
    name,
    pinCode,
    zone: input.zone === 'Expansion' ? 'Expansion' : 'Primary',
    isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
    etaText: (input.etaText ?? '').trim() || store.settings.estimatedDeliveryTime,
    deliveryChargeOverride:
      input.deliveryChargeOverride !== undefined && Number(input.deliveryChargeOverride) >= 0
        ? Math.round(Number(input.deliveryChargeOverride))
        : undefined,
  };
  store.deliveryAreas.push(area);
  persistStore();
  return area;
}

export function deleteDeliveryAreaAdmin(id: string): void {
  store.deliveryAreas = store.deliveryAreas.filter((a) => a.id !== id);
  persistStore();
}

// Coupons
export function getCouponsAdmin(): Coupon[] {
  return [...store.coupons];
}

export function upsertCouponAdmin(input: Partial<Coupon>): Coupon {
  const code = (input.code ?? '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (code.length < 3) throw new Error('Coupon code must be at least 3 alphanumeric characters.');
  const discountValue = Number(input.discountValue);
  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    throw new Error('Discount value must be greater than zero.');
  }
  const discountType = input.discountType === 'percent' ? 'percent' : 'flat';
  if (discountType === 'percent' && discountValue > 80) {
    throw new Error('Percentage discount cannot exceed 80%.');
  }

  if (input.id) {
    const existing = store.coupons.find((c) => c.id === input.id);
    if (!existing) throw new Error('Coupon not found.');
    existing.code = code;
    existing.title = (input.title ?? '').trim() || code;
    existing.description = (input.description ?? '').trim();
    existing.discountType = discountType;
    existing.discountValue = Math.round(discountValue);
    existing.minOrderAmount = Math.max(0, Math.round(Number(input.minOrderAmount ?? 0)));
    existing.maxDiscount =
      input.maxDiscount && Number(input.maxDiscount) > 0
        ? Math.round(Number(input.maxDiscount))
        : undefined;
    existing.isActive = Boolean(input.isActive);
    existing.isFestivalOffer = Boolean(input.isFestivalOffer);
    persistStore();
    return existing;
  }

  if (store.coupons.some((c) => c.code.toUpperCase() === code)) {
    throw new Error('A coupon with this code already exists.');
  }

  const coupon: Coupon = {
    id: `cpn-${crypto.randomBytes(4).toString('hex')}`,
    code,
    title: (input.title ?? '').trim() || code,
    description: (input.description ?? '').trim(),
    discountType,
    discountValue: Math.round(discountValue),
    minOrderAmount: Math.max(0, Math.round(Number(input.minOrderAmount ?? 0))),
    maxDiscount:
      input.maxDiscount && Number(input.maxDiscount) > 0
        ? Math.round(Number(input.maxDiscount))
        : undefined,
    isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
    isFestivalOffer: Boolean(input.isFestivalOffer),
    createdAt: new Date().toISOString(),
  };
  store.coupons.unshift(coupon);
  persistStore();
  return coupon;
}

export function deleteCouponAdmin(id: string): void {
  store.coupons = store.coupons.filter((c) => c.id !== id);
  persistStore();
}

// Banners
export function getBannersAdmin(): Banner[] {
  return [...store.banners].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function upsertBannerAdmin(input: Partial<Banner>): Banner {
  const title = (input.title ?? '').trim();
  if (!title) throw new Error('Banner title is required.');

  if (input.id) {
    const existing = store.banners.find((b) => b.id === input.id);
    if (!existing) throw new Error('Banner not found.');
    existing.title = title;
    existing.subtitle = (input.subtitle ?? '').trim();
    existing.ctaLabel = (input.ctaLabel ?? '').trim() || 'Shop Now';
    existing.ctaTarget =
      input.ctaTarget && ['shop', 'offers', 'track', 'support'].includes(input.ctaTarget)
        ? input.ctaTarget
        : 'shop';
    existing.ctaCategoryId = input.ctaCategoryId || undefined;
    existing.placement = input.placement === 'announcement' ? 'announcement' : 'promo';
    existing.image = input.image ? sanitizeImageUrl(input.image, '') || undefined : existing.image;
    existing.isActive = Boolean(input.isActive);
    existing.sortOrder = Number(input.sortOrder ?? existing.sortOrder);
    persistStore();
    return existing;
  }

  const banner: Banner = {
    id: `bnr-${crypto.randomBytes(4).toString('hex')}`,
    title,
    subtitle: (input.subtitle ?? '').trim(),
    ctaLabel: (input.ctaLabel ?? '').trim() || 'Shop Now',
    ctaTarget:
      input.ctaTarget && ['shop', 'offers', 'track', 'support'].includes(input.ctaTarget)
        ? input.ctaTarget
        : 'shop',
    ctaCategoryId: input.ctaCategoryId || undefined,
    placement: input.placement === 'announcement' ? 'announcement' : 'promo',
    image: input.image ? sanitizeImageUrl(input.image, '') || undefined : undefined,
    isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
    sortOrder: store.banners.length + 1,
  };
  store.banners.push(banner);
  persistStore();
  return banner;
}

export function deleteBannerAdmin(id: string): void {
  store.banners = store.banners.filter((b) => b.id !== id);
  persistStore();
}

// Settings
export function updateSettingsAdmin(input: Partial<StoreSettings>): StoreSettings {
  const s = store.settings;
  if (typeof input.ownerName === 'string' && input.ownerName.trim()) s.ownerName = input.ownerName.trim();
  if (typeof input.tagline === 'string' && input.tagline.trim()) s.tagline = input.tagline.trim();
  if (typeof input.baseLocation === 'string' && input.baseLocation.trim()) s.baseLocation = input.baseLocation.trim();
  if (typeof input.expansionLocation === 'string' && input.expansionLocation.trim()) {
    s.expansionLocation = input.expansionLocation.trim();
  }
  if (input.defaultDeliveryCharge !== undefined) {
    s.defaultDeliveryCharge = Math.max(0, Math.round(Number(input.defaultDeliveryCharge)));
  }
  if (input.freeDeliveryThreshold !== undefined) {
    s.freeDeliveryThreshold = Math.max(0, Math.round(Number(input.freeDeliveryThreshold)));
  }
  if (input.minOrderAmount !== undefined) {
    s.minOrderAmount = Math.max(0, Math.round(Number(input.minOrderAmount)));
  }
  if (typeof input.estimatedDeliveryTime === 'string' && input.estimatedDeliveryTime.trim()) {
    s.estimatedDeliveryTime = input.estimatedDeliveryTime.trim();
  }
  if (typeof input.whatsappNumber === 'string') {
    s.whatsappNumber = input.whatsappNumber.replace(/\D/g, '');
  }
  if (typeof input.supportPhone === 'string') s.supportPhone = input.supportPhone.trim();
  if (typeof input.supportEmail === 'string') s.supportEmail = input.supportEmail.trim();
  if (typeof input.storeAddress === 'string') s.storeAddress = input.storeAddress.trim();
  if (typeof input.businessHours === 'string') s.businessHours = input.businessHours.trim();
  if (typeof input.showSampleNotice === 'boolean') s.showSampleNotice = input.showSampleNotice;
  if (typeof input.codEnabled === 'boolean') s.codEnabled = input.codEnabled;
  persistStore();
  return { ...s };
}

export function getAdminReviews(): CustomerReview[] {
  return [...store.reviews];
}

export function deleteReviewAdmin(id: string): void {
  store.reviews = store.reviews.filter((r) => r.id !== id);
  persistStore();
}
