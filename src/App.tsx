import { useCallback, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type {
  AppView,
  CartItem,
  CartQuote,
  CustomerProfile,
  Order,
  PublicStorefrontData,
} from './shared/types.ts';
import { api, setCustomerToken } from './lib/api.ts';
import { Header } from './components/store/Header.tsx';
import { UtilityBar } from './components/store/UtilityBar.tsx';
import { CartDrawer } from './components/store/CartDrawer.tsx';
import { LocationModal } from './components/store/LocationModal.tsx';
import { Footer } from './components/store/Footer.tsx';
import { HomeView } from './components/views/HomeView.tsx';
import { ShopView } from './components/views/ShopView.tsx';
import { ProductDetailView } from './components/views/ProductDetailView.tsx';
import { OffersView } from './components/views/OffersView.tsx';
import { CheckoutView } from './components/views/CheckoutView.tsx';
import { TrackOrderView } from './components/views/TrackOrderView.tsx';
import { AccountView } from './components/views/AccountView.tsx';
import { SupportView } from './components/views/SupportView.tsx';
import { AdminView } from './components/views/AdminView.tsx';

const CART_STORAGE_KEY = 'shiva_shop_cart_v1';

function loadSavedCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i): i is CartItem =>
        Boolean(i) &&
        typeof i.productId === 'string' &&
        typeof i.quantity === 'number' &&
        i.quantity > 0,
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [data, setData] = useState<PublicStorefrontData | null>(null);
  const [loadingStore, setLoadingStore] = useState(true);
  const [storeError, setStoreError] = useState<string | null>(null);

  const [view, setView] = useState<AppView>('home');
  const [supportTab, setSupportTab] = useState<string>('contact');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [trackPrefill, setTrackPrefill] = useState<{ orderId: string; mobile: string }>({
    orderId: '',
    mobile: '',
  });

  const [selectedPin, setSelectedPin] = useState('843127');
  const [selectedAreaName, setSelectedAreaName] = useState('Ambara Chowk');
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>(() => loadSavedCart());
  const [couponCode, setCouponCode] = useState('');
  const [cartQuote, setCartQuote] = useState<CartQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);

  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const fetchStorefront = useCallback(async () => {
    try {
      setStoreError(null);
      const res = await api.getStorefront();
      setData(res);
    } catch (err) {
      setStoreError(err instanceof Error ? err.message : 'Unable to load store catalog.');
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    fetchStorefront();
  }, [fetchStorefront]);

  // Persist shopping cart contents between visits
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore storage errors
    }
  }, [cartItems]);

  // Refresh authoritative server cart quote whenever cart or coupon changes
  useEffect(() => {
    if (cartItems.length === 0) {
      setCartQuote(null);
      return;
    }
    let cancelled = false;
    setQuoteLoading(true);
    api
      .quoteCart({ items: cartItems, couponCode, pinCode: selectedPin, village: selectedAreaName })
      .then((q) => {
        if (!cancelled) setCartQuote(q);
      })
      .catch(() => {
        if (!cancelled) setCartQuote(null);
      })
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cartItems, couponCode, selectedPin, selectedAreaName, data]);

  const cartMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const item of cartItems) {
      m.set(item.productId, item.quantity);
    }
    return m;
  }, [cartItems]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.quantity, 0),
    [cartItems],
  );

  const navigate = (nextView: AppView, tab?: string) => {
    if (tab && nextView === 'support') setSupportTab(tab);
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (productId: string) => {
    const prod = data?.products.find((p) => p.id === productId);
    if (!prod || !prod.isAvailable || prod.stock <= 0) {
      showToast('This item is currently out of stock.');
      return;
    }
    setCartItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        if (existing.quantity >= prod.stock) {
          showToast(`Only ${prod.stock} units available.`);
          return prev;
        }
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [...prev, { productId, quantity: 1 }];
    });
    showToast(`Added ${prod.name} to basket.`);
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCartItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    const prod = data?.products.find((p) => p.id === productId);
    const maxQty = prod ? prod.stock : quantity;
    const clamped = Math.min(quantity, maxQty);
    setCartItems((prev) => {
      const exists = prev.some((i) => i.productId === productId);
      if (!exists) return [...prev, { productId, quantity: clamped }];
      return prev.map((i) => (i.productId === productId ? { ...i, quantity: clamped } : i));
    });
  };

  const handleRemoveItem = (productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    navigate('shop');
  };

  const handleOpenProduct = (productId: string) => {
    setSelectedProductId(productId);
    navigate('product');
  };

  const handleOrderSuccess = (_order: Order) => {
    setCartItems([]);
    setCouponCode('');
    fetchStorefront();
  };

  const handleGoTrackOrder = (orderId: string, mobile: string) => {
    setTrackPrefill({ orderId, mobile });
    navigate('track');
  };

  if (loadingStore) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-brand-900">
        <div className="text-center space-y-2">
          <p className="font-display text-xl font-bold tracking-tight">SHIVA SHOP</p>
          <p className="text-sm text-ink-muted">Loading fresh catalog...</p>
        </div>
      </div>
    );
  }

  if (storeError || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas p-6">
        <div className="bg-white border border-line rounded-2xl p-8 max-w-md text-center space-y-3">
          <h1 className="font-display text-xl font-bold text-brand-900">Unable to load store</h1>
          <p className="text-sm text-ink-muted">{storeError || 'Please try again shortly.'}</p>
          <button
            type="button"
            onClick={fetchStorefront}
            className="px-5 py-2.5 rounded-lg bg-brand-700 text-white text-sm font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const announcementBanner = data.banners.find((b) => b.placement === 'announcement' && b.isActive);
  const selectedProduct = selectedProductId
    ? data.products.find((p) => p.id === selectedProductId)
    : undefined;
  const selectedProductCategory = selectedProduct
    ? data.categories.find((c) => c.id === selectedProduct.categoryId)
    : undefined;
  const relatedProducts = selectedProduct
    ? data.products
        .filter((p) => p.categoryId === selectedProduct.categoryId && p.id !== selectedProduct.id)
        .slice(0, 4)
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Slim Dismissible Announcement Bar (non-sticky so mobile sticky height stays well under 15%) */}
      {announcementBanner && !announcementDismissed && view !== 'admin' && (
        <div className="bg-brand-900 text-white text-xs px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <p className="truncate">{announcementBanner.title}</p>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="text-accent-200 underline underline-offset-2 font-semibold cursor-pointer whitespace-nowrap"
              >
                {announcementBanner.ctaLabel || 'Check PIN'}
              </button>
              <button
                type="button"
                onClick={() => setAnnouncementDismissed(true)}
                className="text-white/70 hover:text-white cursor-pointer"
                aria-label="Dismiss announcement"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Single-Row Sticky Top Navigation Bar */}
      <Header
        currentView={view}
        onNavigate={(v) => navigate(v)}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Non-sticky Location Selector & Live Search Utility Bar */}
      {view !== 'admin' && (
        <UtilityBar
          products={data.products}
          settings={data.settings}
          selectedPin={selectedPin}
          selectedAreaName={selectedAreaName}
          onOpenLocation={() => setLocationModalOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSubmitSearch={(q) => {
            setSearchQuery(q);
            setSelectedCategoryId('');
            navigate('shop');
          }}
          onSelectProduct={handleOpenProduct}
        />
      )}

      {/* Main Content */}
      <main className="flex-1">
        {view === 'home' && (
          <HomeView
            settings={data.settings}
            categories={data.categories}
            products={data.products}
            coupons={data.coupons}
            banners={data.banners}
            reviews={data.reviews}
            cartMap={cartMap}
            onAdd={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            onOpenProduct={handleOpenProduct}
            onSelectCategory={handleSelectCategory}
            onNavigate={(v) => navigate(v)}
            onOpenLocation={() => setLocationModalOpen(true)}
            onApplyCoupon={(code) => {
              setCouponCode(code);
              showToast(`Coupon ${code} applied to basket.`);
            }}
          />
        )}

        {view === 'shop' && (
          <ShopView
            categories={data.categories}
            products={data.products}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            cartMap={cartMap}
            onAdd={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            onOpenProduct={handleOpenProduct}
          />
        )}

        {view === 'product' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            category={selectedProductCategory}
            relatedProducts={relatedProducts}
            settings={data.settings}
            cartQuantity={cartMap.get(selectedProduct.id) ?? 0}
            cartMap={cartMap}
            onBack={() => navigate('shop')}
            onSetCartQuantity={handleUpdateQuantity}
            onAdd={handleAddToCart}
            onOpenProduct={handleOpenProduct}
            onOpenCart={() => setCartOpen(true)}
          />
        )}

        {view === 'offers' && (
          <OffersView
            settings={data.settings}
            coupons={data.coupons}
            banners={data.banners}
            products={data.products}
            categories={data.categories}
            cartMap={cartMap}
            onAdd={handleAddToCart}
            onUpdateQuantity={handleUpdateQuantity}
            onOpenProduct={handleOpenProduct}
            onApplyCoupon={(code) => {
              setCouponCode(code);
              showToast(`Coupon ${code} applied to basket.`);
            }}
          />
        )}

        {view === 'checkout' && (
          <CheckoutView
            settings={data.settings}
            deliveryAreas={data.deliveryAreas}
            customer={customer}
            cartItems={cartItems}
            couponCode={couponCode}
            onApplyCoupon={setCouponCode}
            selectedPin={selectedPin}
            selectedAreaName={selectedAreaName}
            onOrderSuccess={handleOrderSuccess}
            onBackToShop={() => navigate('shop')}
            onGoTrackOrder={handleGoTrackOrder}
          />
        )}

        {view === 'track' && (
          <TrackOrderView
            initialOrderId={trackPrefill.orderId}
            initialMobile={trackPrefill.mobile}
          />
        )}

        {view === 'account' && (
          <AccountView
            customer={customer}
            onAuthSuccess={(profile, token) => {
              setCustomerToken(token);
              setCustomer(profile);
              showToast(`Welcome back, ${profile.fullName}.`);
            }}
            onCustomerUpdate={setCustomer}
            onLogout={() => {
              setCustomerToken(null);
              setCustomer(null);
              showToast('Signed out.');
            }}
            onTrackOrder={handleGoTrackOrder}
            onReviewSubmitted={fetchStorefront}
          />
        )}

        {view === 'support' && (
          <SupportView settings={data.settings} initialTab={supportTab} />
        )}

        {view === 'admin' && (
          <AdminView
            categories={data.categories}
            settings={data.settings}
            onDataChanged={fetchStorefront}
          />
        )}
      </main>

      <Footer settings={data.settings} onNavigate={navigate} />

      {/* Overlays */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        quote={cartQuote}
        loading={quoteLoading}
        couponCode={couponCode}
        onApplyCoupon={setCouponCode}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCartItems([])}
        onProceedCheckout={() => navigate('checkout')}
        onBrowseShop={() => navigate('shop')}
      />

      <LocationModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        areas={data.deliveryAreas}
        selectedPin={selectedPin}
        onSelectLocation={(pin, areaName) => {
          setSelectedPin(pin);
          setSelectedAreaName(areaName);
          showToast(`Delivery set to ${areaName} (${pin}).`);
        }}
      />

      {/* Transient Feedback Toast */}
      {toast && (
        <div
          className="fixed bottom-5 right-5 z-50 bg-brand-950 text-white text-sm font-medium px-4 py-2.5 rounded-lg shadow-xl border border-white/10"
          role="status"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
