export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Packed'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'Cash on Delivery';

export type AppView =
  | 'home'
  | 'shop'
  | 'product'
  | 'checkout'
  | 'track'
  | 'account'
  | 'offers'
  | 'support'
  | 'admin';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  iconKey: string;
  sortOrder: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  brand: string;
  weight: string;
  price: number;
  originalPrice?: number;
  stock: number;
  lowStockThreshold: number;
  description: string;
  image: string;
  isAvailable: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isRecommended: boolean;
  isFeaturedOffer: boolean;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  mobile: string;
  addressLine: string;
  village: string;
  landmark: string;
  pinCode: string;
  isDefault: boolean;
}

export interface CustomerProfile {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  addresses: SavedAddress[];
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  brand: string;
  weight: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  image: string;
}

export interface Order {
  id: string;
  customerId?: string;
  customerName: string;
  mobile: string;
  addressLine: string;
  village: string;
  landmark: string;
  pinCode: string;
  orderNotes: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentCollected: boolean;
  status: OrderStatus;
  deliveryPerson?: string;
  estimatedDelivery: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: Array<{
    status: OrderStatus;
    timestamp: string;
    note?: string;
  }>;
}

export interface DeliveryArea {
  id: string;
  name: string;
  pinCode: string;
  zone: 'Primary' | 'Expansion';
  isActive: boolean;
  deliveryChargeOverride?: number;
  etaText: string;
}

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'flat' | 'percent';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  isActive: boolean;
  isFestivalOffer: boolean;
  createdAt: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaTarget: 'shop' | 'offers' | 'track' | 'support';
  ctaCategoryId?: string;
  placement: 'announcement' | 'promo';
  image?: string;
  isActive: boolean;
  sortOrder: number;
}

export interface RestockRecord {
  id: string;
  productId: string;
  productName: string;
  quantityAdded: number;
  wholesaleUnitCost: number;
  totalCost: number;
  supplierName: string;
  note: string;
  recordedAt: string;
}

export interface CustomerReview {
  id: string;
  orderId: string;
  customerName: string;
  village: string;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface StoreSettings {
  brandName: string;
  ownerName: string;
  tagline: string;
  baseLocation: string;
  expansionLocation: string;
  defaultDeliveryCharge: number;
  freeDeliveryThreshold: number;
  minOrderAmount: number;
  estimatedDeliveryTime: string;
  whatsappNumber: string;
  supportPhone: string;
  supportEmail: string;
  storeAddress: string;
  businessHours: string;
  showSampleNotice: boolean;
  codEnabled: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface CartQuote {
  items: Array<{
    productId: string;
    name: string;
    brand: string;
    weight: string;
    unitPrice: number;
    originalPrice?: number;
    quantity: number;
    lineTotal: number;
    stock: number;
    isAvailable: boolean;
    image: string;
    error?: string;
  }>;
  subtotal: number;
  discountAmount: number;
  appliedCoupon?: {
    code: string;
    title: string;
    discountType: 'flat' | 'percent';
    discountValue: number;
  };
  couponError?: string;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  amountForFreeDelivery: number;
  minOrderAmount: number;
  meetsMinimumOrder: boolean;
  deliveryEligible: boolean;
  deliveryMessage?: string;
  estimatedDelivery: string;
  totalAmount: number;
  hasStockIssues: boolean;
}

export interface PublicStorefrontData {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  deliveryAreas: DeliveryArea[];
  coupons: Coupon[];
  banners: Banner[];
  reviews: CustomerReview[];
}

export interface AdminOverviewStats {
  totalOrders: number;
  pendingOrders: number;
  activeDeliveryOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalSales: number;
  totalProducts: number;
  lowStockProducts: Product[];
  outOfStockProducts: Product[];
  totalCustomers: number;
  recentOrders: Order[];
  totalRestockSpend: number;
}
