import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Trash2,
} from 'lucide-react';
import type {
  AdminOverviewStats,
  Banner,
  Category,
  Coupon,
  CustomerReview,
  DeliveryArea,
  Order,
  OrderStatus,
  Product,
  RestockRecord,
  StoreSettings,
} from '../../shared/types.ts';
import { api, getAdminToken, setAdminToken } from '../../lib/api.ts';
import { formatDateTime, formatINR, getOrderStatusStyle } from '../../lib/format.ts';
import { STORE_IMAGES } from '../../lib/images.ts';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'delivery'
  | 'coupons'
  | 'banners'
  | 'settings';

interface AdminViewProps {
  categories: Category[];
  settings: StoreSettings;
  onDataChanged: () => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Packed',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const NAV_TABS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'products', label: 'Products', icon: Boxes },
  { id: 'categories', label: 'Categories', icon: FolderTree },
  { id: 'inventory', label: 'Inventory & Restocks', icon: AlertTriangle },
  { id: 'delivery', label: 'Delivery Areas', icon: MapPin },
  { id: 'coupons', label: 'Coupons & Offers', icon: Tag },
  { id: 'banners', label: 'Banners', icon: ImageIcon },
  { id: 'settings', label: 'Settings & Launch', icon: Settings },
];

export function AdminView({ categories, settings, onDataChanged }: AdminViewProps) {
  const [adminUser, setAdminUser] = useState<{ name: string; email: string } | null>(
    getAdminToken() ? { name: settings.ownerName, email: 'Owner' } : null,
  );
  const [authStatus, setAuthStatus] = useState<{
    hasEnvPasscode: boolean;
    isClaimed: boolean;
    adminEmailHint: string | null;
  } | null>(null);
  const [loginName, setLoginName] = useState('Shivam');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Admin datasets
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [restocks, setRestocks] = useState<RestockRecord[]>([]);
  const [areas, setAreas] = useState<DeliveryArea[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(settings);

  // Filters
  const [orderFilter, setOrderFilter] = useState<string>('ALL');

  // Product Form
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);

  // Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Restock Form
  const [rstProdId, setRstProdId] = useState('');
  const [rstQty, setRstQty] = useState('10');
  const [rstCost, setRstCost] = useState('0');
  const [rstSupplier, setRstSupplier] = useState('');
  const [rstNote, setRstNote] = useState('');

  // Delivery Area Form
  const [areaName, setAreaName] = useState('');
  const [areaPin, setAreaPin] = useState('843127');
  const [areaZone, setAreaZone] = useState<'Primary' | 'Expansion'>('Primary');
  const [areaEta, setAreaEta] = useState('2 to 5 hours (Same Day)');

  // Coupon Form
  const [cpnCode, setCpnCode] = useState('');
  const [cpnTitle, setCpnTitle] = useState('');
  const [cpnDesc, setCpnDesc] = useState('');
  const [cpnType, setCpnType] = useState<'flat' | 'percent'>('flat');
  const [cpnVal, setCpnVal] = useState('50');
  const [cpnMin, setCpnMin] = useState('499');
  const [cpnFestival, setCpnFestival] = useState(false);

  // Banner Form
  const [bnrTitle, setBnrTitle] = useState('');
  const [bnrSub, setBnrSub] = useState('');
  const [bnrCta, setBnrCta] = useState('Shop Now');
  const [bnrPlacement, setBnrPlacement] = useState<'announcement' | 'promo'>('promo');
  const [bnrImage, setBnrImage] = useState<string>(STORE_IMAGES.grainsAtta);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    api
      .getAdminStatus()
      .then((s) => {
        setAuthStatus(s);
        if (s.adminEmailHint && !loginEmail) setLoginEmail(s.adminEmailHint);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const loadAllAdmin = useCallback(async () => {
    if (!getAdminToken()) return;
    setLoading(true);
    try {
      const [ov, ord, prod, rst, ar, cpn, bnr, rev] = await Promise.all([
        api.adminOverview(),
        api.adminOrders(),
        api.adminProducts(),
        api.adminRestocks(),
        api.adminDeliveryAreas(),
        api.adminCoupons(),
        api.adminBanners(),
        api.adminReviews(),
      ]);
      setOverview(ov);
      setOrders(ord.orders);
      setProducts(prod.products);
      setRestocks(rst.restocks);
      setAreas(ar.areas);
      setCoupons(cpn.coupons);
      setBanners(bnr.banners);
      setReviews(rev.reviews);
      if (!rstProdId && prod.products.length > 0) {
        setRstProdId(prod.products[0].id);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [rstProdId]);

  useEffect(() => {
    if (adminUser) {
      loadAllAdmin();
    }
  }, [adminUser, loadAllAdmin]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authStatus && !authStatus.hasEnvPasscode && !authStatus.isClaimed) {
        const res = await api.claimAdmin({ name: loginName, email: loginEmail, password: loginPassword });
        setAdminToken(res.token);
        setAdminUser({ name: res.name, email: res.email });
        setAuthStatus({ hasEnvPasscode: false, isClaimed: true, adminEmailHint: res.email });
      } else {
        const res = await api.loginAdmin({ email: loginEmail, password: loginPassword });
        setAdminToken(res.token);
        setAdminUser({ name: res.name, email: res.email });
      }
      setLoginPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setAdminUser(null);
    setOverview(null);
  };

  // --- Handlers ---
  const handleOrderUpdate = async (
    orderId: string,
    payload: { status?: OrderStatus; deliveryPerson?: string; paymentCollected?: boolean },
  ) => {
    try {
      await api.adminUpdateOrder(orderId, payload);
      notify(`Order ${orderId} updated.`);
      await loadAllAdmin();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      if (editingProduct.id) {
        await api.adminUpdateProduct(editingProduct.id, editingProduct);
        notify('Product updated.');
      } else {
        await api.adminCreateProduct(editingProduct);
        notify('Product added to catalog.');
      }
      setEditingProduct(null);
      await loadAllAdmin();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save product.');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    try {
      await api.adminDeleteProduct(id);
      notify(`Deleted ${name}.`);
      await loadAllAdmin();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminCreateCategory({ name: catName, description: catDesc });
      setCatName('');
      setCatDesc('');
      notify('Category created.');
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create category.');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await api.adminDeleteCategory(id);
      notify('Category deleted.');
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cannot delete category.');
    }
  };

  const handleRecordRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminRecordRestock({
        productId: rstProdId,
        quantityAdded: Number(rstQty),
        wholesaleUnitCost: Number(rstCost),
        supplierName: rstSupplier,
        note: rstNote,
      });
      setRstQty('10');
      setRstCost('0');
      setRstNote('');
      notify('Restock recorded and inventory updated.');
      await loadAllAdmin();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to record restock.');
    }
  };

  const handleSaveArea = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminSaveDeliveryArea({
        name: areaName,
        pinCode: areaPin,
        zone: areaZone,
        etaText: areaEta,
        isActive: areaZone === 'Primary',
      });
      setAreaName('');
      notify('Delivery area saved.');
      await loadAllAdmin();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save area.');
    }
  };

  const handleToggleArea = async (area: DeliveryArea) => {
    try {
      await api.adminSaveDeliveryArea({ ...area, isActive: !area.isActive });
      notify(`${area.name} ${!area.isActive ? 'activated' : 'paused'}.`);
      await loadAllAdmin();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update area.');
    }
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminSaveCoupon({
        code: cpnCode,
        title: cpnTitle,
        description: cpnDesc,
        discountType: cpnType,
        discountValue: Number(cpnVal),
        minOrderAmount: Number(cpnMin),
        isActive: true,
        isFestivalOffer: cpnFestival,
      });
      setCpnCode('');
      setCpnTitle('');
      setCpnDesc('');
      notify('Coupon saved.');
      await loadAllAdmin();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save coupon.');
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminSaveBanner({
        title: bnrTitle,
        subtitle: bnrSub,
        ctaLabel: bnrCta,
        ctaTarget: 'shop',
        placement: bnrPlacement,
        image: bnrPlacement === 'promo' ? bnrImage : undefined,
        isActive: true,
      });
      setBnrTitle('');
      setBnrSub('');
      notify('Banner saved.');
      await loadAllAdmin();
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save banner.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.adminUpdateSettings(settingsDraft);
      notify('Store settings updated.');
      onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update settings.');
    }
  };

  // --- Auth Gate ---
  if (!adminUser) {
    const isFirstRunSetup = Boolean(authStatus && !authStatus.hasEnvPasscode && !authStatus.isClaimed);
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 text-center">
            <div className="w-12 h-12 rounded-xl bg-brand-900 text-accent-200 mx-auto flex items-center justify-center mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-brand-900">
              {isFirstRunSetup ? 'Owner First-Run Setup' : 'SHIVA SHOP Admin Sign In'}
            </h1>
            <p className="text-sm text-ink-muted">
              {isFirstRunSetup
                ? 'Set your private owner email and password to lock and manage SHIVA SHOP.'
                : authStatus?.hasEnvPasscode
                ? 'Enter your configured ADMIN_PASSCODE to open the owner dashboard.'
                : 'Sign in with your claimed owner email and password.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {isFirstRunSetup && (
              <div className="space-y-1">
                <label className="block text-sm font-medium text-ink">Owner Name</label>
                <input
                  required
                  type="text"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm"
                />
              </div>
            )}

            {!authStatus?.hasEnvPasscode && (
              <div className="space-y-1">
                <label className="block text-sm font-medium text-ink">Owner Email</label>
                <input
                  required
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="shivam@example.com"
                  className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm"
                />
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-sm font-medium text-ink">
                {authStatus?.hasEnvPasscode ? 'Admin Passcode' : 'Password (min 8 chars)'}
              </label>
              <input
                required
                type="password"
                minLength={isFirstRunSetup ? 8 : 1}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm"
              />
            </div>

            {authError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-lg bg-brand-900 hover:bg-brand-800 text-white text-sm font-semibold cursor-pointer min-h-[46px]"
            >
              {authLoading
                ? 'Verifying...'
                : isFirstRunSetup
                ? 'Save Owner Account & Enter Dashboard'
                : 'Sign In to Admin'}
            </button>
          </form>

          {isFirstRunSetup && (
            <p className="text-xs text-ink-muted bg-accent-50 border border-accent-200 rounded-lg p-3">
              Passwords are stored only as salted cryptographic hashes on the server. For deployment, you can also set{' '}
              <code className="font-mono">ADMIN_PASSCODE</code> in environment secrets.
            </p>
          )}
        </div>
      </div>
    );
  }

  const filteredOrders =
    orderFilter === 'ALL' ? orders : orders.filter((o) => o.status === orderFilter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-brand-900">
            Owner Dashboard
          </h1>
          <p className="text-xs text-ink-muted mt-0.5">
            Signed in as <strong className="text-ink">{adminUser.name}</strong> ({adminUser.email}) · Live store data
          </p>
        </div>
        <div className="flex items-center gap-3">
          {toast && (
            <span className="text-xs font-semibold text-brand-800 bg-brand-50 border border-brand-700/20 px-3 py-1.5 rounded-lg">
              {toast}
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-xs font-semibold text-ink cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[230px_1fr] gap-6 items-start">
        {/* Sidebar */}
        <nav className="bg-white border border-line rounded-xl p-2 flex lg:flex-col overflow-x-auto lg:overflow-visible gap-1">
          {NAV_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm whitespace-nowrap cursor-pointer transition-colors ${
                tab === id ? 'bg-brand-900 text-white font-semibold' : 'text-ink-muted hover:bg-brand-50 hover:text-ink'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {/* Main Content Panel */}
        <div className="min-w-0 space-y-6">
          {loading && !overview ? (
            <p className="text-sm text-ink-muted">Loading admin workspace...</p>
          ) : null}

          {/* OVERVIEW */}
          {tab === 'overview' && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-line rounded-xl p-5">
                  <p className="text-xs text-ink-muted">Total Orders</p>
                  <p className="font-display text-3xl font-bold text-brand-900 tabular-nums mt-1">
                    {overview.totalOrders}
                  </p>
                </div>
                <div className="bg-white border border-line rounded-xl p-5">
                  <p className="text-xs text-ink-muted">Pending / Confirmed</p>
                  <p className="font-display text-3xl font-bold text-amber-700 tabular-nums mt-1">
                    {overview.pendingOrders}
                  </p>
                </div>
                <div className="bg-white border border-line rounded-xl p-5">
                  <p className="text-xs text-ink-muted">Delivered</p>
                  <p className="font-display text-3xl font-bold text-emerald-700 tabular-nums mt-1">
                    {overview.completedOrders}
                  </p>
                </div>
                <div className="bg-white border border-line rounded-xl p-5">
                  <p className="text-xs text-ink-muted">Recorded Sales</p>
                  <p className="font-display text-3xl font-bold text-brand-900 tabular-nums mt-1">
                    {formatINR(overview.totalSales)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="bg-white border border-line rounded-xl p-4">
                  <p className="text-xs text-ink-muted">Catalog Products</p>
                  <p className="font-bold text-lg text-ink tabular-nums mt-0.5">{overview.totalProducts}</p>
                </div>
                <div className="bg-white border border-line rounded-xl p-4">
                  <p className="text-xs text-ink-muted">Low / Out-of-Stock Alerts</p>
                  <p className="font-bold text-lg text-amber-700 tabular-nums mt-0.5">
                    {overview.lowStockProducts.length} low · {overview.outOfStockProducts.length} out
                  </p>
                </div>
                <div className="bg-white border border-line rounded-xl p-4">
                  <p className="text-xs text-ink-muted">Wholesale Restock Spend</p>
                  <p className="font-bold text-lg text-ink tabular-nums mt-0.5">
                    {formatINR(overview.totalRestockSpend)}
                  </p>
                </div>
              </div>

              {(overview.lowStockProducts.length > 0 || overview.outOfStockProducts.length > 0) && (
                <div className="bg-accent-50 border border-accent-200 rounded-xl p-5 space-y-2">
                  <h2 className="font-display text-base font-bold text-brand-950 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                    <span>Inventory Alerts</span>
                  </h2>
                  <ul className="text-xs text-ink space-y-1">
                    {overview.outOfStockProducts.map((p) => (
                      <li key={p.id}>
                        <strong className="text-rose-800">Out of stock:</strong> {p.name} ({p.weight})
                      </li>
                    ))}
                    {overview.lowStockProducts.map((p) => (
                      <li key={p.id}>
                        <strong className="text-amber-800">Low stock ({p.stock} left):</strong> {p.name} ({p.weight})
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="bg-white border border-line rounded-xl p-5 space-y-3">
                <h2 className="font-display text-lg font-bold text-brand-900">Recent Orders</h2>
                {overview.recentOrders.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    No customer orders placed yet. Orders appear here immediately after checkout—zero fake orders are seeded.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-ink-muted border-b border-line">
                        <tr>
                          <th className="py-2 pr-4">Order ID</th>
                          <th className="py-2 pr-4">Customer</th>
                          <th className="py-2 pr-4">Village</th>
                          <th className="py-2 pr-4">Total</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {overview.recentOrders.map((o) => (
                          <tr key={o.id}>
                            <td className="py-2.5 pr-4 font-mono text-xs">{o.id}</td>
                            <td className="py-2.5 pr-4">{o.customerName}</td>
                            <td className="py-2.5 pr-4 text-ink-muted">{o.village}</td>
                            <td className="py-2.5 pr-4 tabular-nums font-semibold">{formatINR(o.totalAmount)}</td>
                            <td className="py-2.5">
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-semibold ${getOrderStatusStyle(o.status).bg} ${getOrderStatusStyle(o.status).text}`}
                              >
                                {o.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ORDERS */}
          {tab === 'orders' && (
            <div className="bg-white border border-line rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-brand-900">Manage Orders ({orders.length})</h2>
                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm"
                >
                  <option value="ALL">All Statuses</option>
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <p className="text-sm text-ink-muted py-6">No orders match this filter.</p>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => (
                    <div key={order.id} className="border border-line rounded-xl p-4 space-y-3">
                      <div className="flex flex-wrap justify-between gap-2">
                        <div>
                          <p className="font-mono font-semibold text-brand-900">{order.id}</p>
                          <p className="text-xs text-ink-muted">{formatDateTime(order.createdAt)}</p>
                        </div>
                        <p className="font-bold text-brand-900 tabular-nums">{formatINR(order.totalAmount)} (COD)</p>
                      </div>
                      <p className="text-sm text-ink">
                        <strong>{order.customerName}</strong> · +91 {order.mobile} · {order.addressLine},{' '}
                        {order.village} ({order.pinCode})
                      </p>
                      <p className="text-xs text-ink-muted">
                        {order.items.map((i) => `${i.name} × ${i.quantity}`).join(' · ')}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-line">
                        <select
                          value={order.status}
                          onChange={(e) => handleOrderUpdate(order.id, { status: e.target.value as OrderStatus })}
                          className="px-3 py-1.5 border border-line rounded-lg text-xs font-semibold"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          defaultValue={order.deliveryPerson || ''}
                          placeholder="Assign delivery person"
                          onBlur={(e) => handleOrderUpdate(order.id, { deliveryPerson: e.target.value })}
                          className="px-3 py-1.5 border border-line rounded-lg text-xs"
                        />
                        <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={order.paymentCollected}
                            onChange={(e) => handleOrderUpdate(order.id, { paymentCollected: e.target.checked })}
                          />
                          <span>COD cash collected</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PRODUCTS */}
          {tab === 'products' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-brand-900">Products ({products.length})</h2>
                <button
                  type="button"
                  onClick={() =>
                    setEditingProduct({
                      name: '',
                      categoryId: categories[0]?.id || '',
                      brand: '',
                      weight: '1 kg',
                      price: 100,
                      stock: 10,
                      lowStockThreshold: 8,
                      description: '',
                      image: STORE_IMAGES.grainsAtta,
                      isAvailable: true,
                      isBestSeller: false,
                      isNewArrival: false,
                      isRecommended: false,
                      isFeaturedOffer: false,
                      isSample: false,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </div>

              {editingProduct && (
                <form onSubmit={handleSaveProduct} className="bg-white border border-brand-700/30 rounded-xl p-5 space-y-4">
                  <h3 className="font-display text-base font-bold text-brand-900">
                    {editingProduct.id ? 'Edit Product' : 'New Product'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input
                      required
                      placeholder="Product Name"
                      value={editingProduct.name || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                      className="px-3 py-2 border border-line rounded-lg text-sm"
                    />
                    <select
                      value={editingProduct.categoryId || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, categoryId: e.target.value })}
                      className="px-3 py-2 border border-line rounded-lg text-sm"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder="Brand"
                      value={editingProduct.brand || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, brand: e.target.value })}
                      className="px-3 py-2 border border-line rounded-lg text-sm"
                    />
                    <input
                      placeholder="Weight / Pack (e.g. 1 kg)"
                      value={editingProduct.weight || ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, weight: e.target.value })}
                      className="px-3 py-2 border border-line rounded-lg text-sm"
                    />
                    <input
                      required
                      type="number"
                      min={1}
                      placeholder="Selling Price (₹)"
                      value={editingProduct.price ?? ''}
                      onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                      className="px-3 py-2 border border-line rounded-lg text-sm tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Original MRP (optional)"
                      value={editingProduct.originalPrice ?? ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          originalPrice: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="px-3 py-2 border border-line rounded-lg text-sm tabular-nums"
                    />
                    <input
                      required
                      type="number"
                      min={0}
                      placeholder="Stock Quantity"
                      value={editingProduct.stock ?? 0}
                      onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })}
                      className="px-3 py-2 border border-line rounded-lg text-sm tabular-nums"
                    />
                    <select
                      value={editingProduct.image || STORE_IMAGES.grainsAtta}
                      onChange={(e) => setEditingProduct({ ...editingProduct, image: e.target.value })}
                      className="px-3 py-2 border border-line rounded-lg text-sm"
                    >
                      <option value={STORE_IMAGES.grainsAtta}>Photo: Grains &amp; Atta</option>
                      <option value={STORE_IMAGES.dalSpices}>Photo: Dal &amp; Spices</option>
                      <option value={STORE_IMAGES.oilGhee}>Photo: Oil &amp; Ghee</option>
                      <option value={STORE_IMAGES.teaSnacks}>Photo: Tea, Snacks &amp; Dry Fruits</option>
                      <option value={STORE_IMAGES.homeDairy}>Photo: Dairy &amp; Home Care</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Product description"
                    value={editingProduct.description || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                    className="w-full px-3 py-2 border border-line rounded-lg text-sm"
                  />
                  <div className="flex flex-wrap gap-4 text-xs">
                    {[
                      { k: 'isBestSeller' as const, l: 'Best Seller' },
                      { k: 'isNewArrival' as const, l: 'New Arrival' },
                      { k: 'isRecommended' as const, l: 'Recommended' },
                      { k: 'isFeaturedOffer' as const, l: 'Featured Offer' },
                      { k: 'isSample' as const, l: 'Mark as Sample' },
                    ].map(({ k, l }) => (
                      <label key={k} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingProduct[k])}
                          onChange={(e) => setEditingProduct({ ...editingProduct, [k]: e.target.checked })}
                        />
                        <span>{l}</span>
                      </label>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="px-5 py-2 rounded-lg bg-brand-700 text-white text-sm font-semibold cursor-pointer">
                      Save Product
                    </button>
                    <button type="button" onClick={() => setEditingProduct(null)} className="px-4 py-2 rounded-lg border border-line text-sm cursor-pointer">
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white border border-line rounded-xl overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-ink-muted border-b border-line bg-canvas">
                    <tr>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-3">Price</th>
                      <th className="py-3 px-3">Stock</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 px-4">
                          <p className="font-semibold text-ink">{p.name}</p>
                          <p className="text-xs text-ink-muted">{p.weight} · {p.brand}</p>
                        </td>
                        <td className="py-2.5 px-3 tabular-nums font-semibold">{formatINR(p.price)}</td>
                        <td className="py-2.5 px-3 tabular-nums">{p.stock}</td>
                        <td className="py-2.5 px-3 text-xs">
                          {p.stock <= 0 ? (
                            <span className="text-rose-700 font-semibold">Out</span>
                          ) : p.stock <= p.lowStockThreshold ? (
                            <span className="text-amber-700 font-semibold">Low</span>
                          ) : (
                            <span className="text-brand-700 font-semibold">In stock</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(p)}
                            className="p-1.5 text-ink-muted hover:text-brand-900 cursor-pointer"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                            className="p-1.5 text-ink-muted hover:text-rose-700 cursor-pointer ml-1"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {tab === 'categories' && (
            <div className="space-y-4">
              <form onSubmit={handleAddCategory} className="bg-white border border-line rounded-xl p-5 flex flex-col sm:flex-row gap-3">
                <input
                  required
                  placeholder="New category name"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm flex-1"
                />
                <input
                  placeholder="Short description"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm flex-1"
                />
                <button type="submit" className="px-4 py-2 rounded-lg bg-brand-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap">
                  Add Category
                </button>
              </form>
              <div className="bg-white border border-line rounded-xl divide-y divide-line">
                {categories.map((c) => (
                  <div key={c.id} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-ink">{c.name}</p>
                      <p className="text-xs text-ink-muted">{c.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c.id)}
                      className="p-1.5 text-ink-muted hover:text-rose-700 cursor-pointer"
                      aria-label={`Delete ${c.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* INVENTORY & RESTOCKS */}
          {tab === 'inventory' && (
            <div className="space-y-6">
              <form onSubmit={handleRecordRestock} className="bg-white border border-line rounded-xl p-5 space-y-4">
                <h2 className="font-display text-lg font-bold text-brand-900">Record Wholesale Purchase / Restock</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <select
                    value={rstProdId}
                    onChange={(e) => setRstProdId(e.target.value)}
                    className="px-3 py-2 border border-line rounded-lg text-sm lg:col-span-2"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.weight}) — Stock: {p.stock}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    type="number"
                    min={1}
                    placeholder="Qty Added"
                    value={rstQty}
                    onChange={(e) => setRstQty(e.target.value)}
                    className="px-3 py-2 border border-line rounded-lg text-sm tabular-nums"
                  />
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.5"
                    placeholder="Wholesale Unit Cost (₹)"
                    value={rstCost}
                    onChange={(e) => setRstCost(e.target.value)}
                    className="px-3 py-2 border border-line rounded-lg text-sm tabular-nums"
                  />
                  <input
                    placeholder="Wholesale Supplier / Mandi"
                    value={rstSupplier}
                    onChange={(e) => setRstSupplier(e.target.value)}
                    className="px-3 py-2 border border-line rounded-lg text-sm sm:col-span-2"
                  />
                  <input
                    placeholder="Note (Bill #, batch)"
                    value={rstNote}
                    onChange={(e) => setRstNote(e.target.value)}
                    className="px-3 py-2 border border-line rounded-lg text-sm sm:col-span-2"
                  />
                </div>
                <button type="submit" className="px-5 py-2.5 rounded-lg bg-brand-700 text-white text-sm font-semibold cursor-pointer">
                  Log Purchase &amp; Add Stock
                </button>
              </form>

              <div className="bg-white border border-line rounded-xl p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-brand-900">Restocking History ({restocks.length})</h3>
                {restocks.length === 0 ? (
                  <p className="text-sm text-ink-muted">No wholesale purchase records logged yet.</p>
                ) : (
                  <ul className="divide-y divide-line text-sm">
                    {restocks.map((r) => (
                      <li key={r.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                        <div>
                          <p className="font-semibold text-ink">
                            +{r.quantityAdded} × {r.productName}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {r.supplierName} {r.note ? `· ${r.note}` : ''} · {formatDateTime(r.recordedAt)}
                          </p>
                        </div>
                        <span className="font-semibold tabular-nums">{formatINR(r.totalCost)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {/* DELIVERY AREAS */}
          {tab === 'delivery' && (
            <div className="space-y-5">
              <form onSubmit={handleSaveArea} className="bg-white border border-line rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  required
                  placeholder="Village / Area name"
                  value={areaName}
                  onChange={(e) => setAreaName(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm"
                />
                <input
                  required
                  maxLength={6}
                  placeholder="PIN Code"
                  value={areaPin}
                  onChange={(e) => setAreaPin(e.target.value.replace(/\D/g, ''))}
                  className="px-3 py-2 border border-line rounded-lg text-sm font-mono"
                />
                <select
                  value={areaZone}
                  onChange={(e) => setAreaZone(e.target.value as 'Primary' | 'Expansion')}
                  className="px-3 py-2 border border-line rounded-lg text-sm"
                >
                  <option value="Primary">Primary (Active)</option>
                  <option value="Expansion">Expansion (Muzaffarpur)</option>
                </select>
                <input
                  placeholder="ETA text"
                  value={areaEta}
                  onChange={(e) => setAreaEta(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm"
                />
                <button type="submit" className="sm:col-span-2 lg:col-span-4 px-5 py-2.5 rounded-lg bg-brand-700 text-white text-sm font-semibold cursor-pointer w-fit">
                  Add Delivery Area
                </button>
              </form>

              <div className="bg-white border border-line rounded-xl divide-y divide-line">
                {areas.map((a) => (
                  <div key={a.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-ink">
                        {a.name} · <span className="font-mono">{a.pinCode}</span>
                      </p>
                      <p className="text-xs text-ink-muted">{a.zone} · {a.etaText}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleArea(a)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                          a.isActive ? 'bg-brand-50 text-brand-800' : 'bg-canvas text-ink-muted border border-line'
                        }`}
                      >
                        {a.isActive ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.adminDeleteDeliveryArea(a.id);
                          await loadAllAdmin();
                          onDataChanged();
                        }}
                        className="p-1.5 text-ink-muted hover:text-rose-700 cursor-pointer"
                        aria-label="Delete area"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COUPONS */}
          {tab === 'coupons' && (
            <div className="space-y-5">
              <form onSubmit={handleSaveCoupon} className="bg-white border border-line rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Code (e.g. FEST100)"
                  value={cpnCode}
                  onChange={(e) => setCpnCode(e.target.value.toUpperCase())}
                  className="px-3 py-2 border border-line rounded-lg text-sm font-mono uppercase"
                />
                <input
                  required
                  placeholder="Title"
                  value={cpnTitle}
                  onChange={(e) => setCpnTitle(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm"
                />
                <select
                  value={cpnType}
                  onChange={(e) => setCpnType(e.target.value as 'flat' | 'percent')}
                  className="px-3 py-2 border border-line rounded-lg text-sm"
                >
                  <option value="flat">Flat ₹ Discount</option>
                  <option value="percent">Percent % Discount</option>
                </select>
                <input
                  required
                  type="number"
                  min={1}
                  placeholder="Value"
                  value={cpnVal}
                  onChange={(e) => setCpnVal(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm tabular-nums"
                />
                <input
                  required
                  type="number"
                  min={0}
                  placeholder="Min Order Amount (₹)"
                  value={cpnMin}
                  onChange={(e) => setCpnMin(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm tabular-nums"
                />
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" checked={cpnFestival} onChange={(e) => setCpnFestival(e.target.checked)} />
                  <span>Festival / Special Offer</span>
                </label>
                <input
                  placeholder="Description"
                  value={cpnDesc}
                  onChange={(e) => setCpnDesc(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm sm:col-span-2 lg:col-span-3"
                />
                <button type="submit" className="px-5 py-2 rounded-lg bg-brand-700 text-white text-sm font-semibold cursor-pointer w-fit">
                  Create Coupon
                </button>
              </form>

              <div className="bg-white border border-line rounded-xl divide-y divide-line">
                {coupons.map((c) => (
                  <div key={c.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono font-semibold text-sm text-brand-900">
                        {c.code} · <span className="font-sans font-normal text-ink">{c.title}</span>
                      </p>
                      <p className="text-xs text-ink-muted">
                        {c.discountType === 'flat' ? formatINR(c.discountValue) : `${c.discountValue}%`} off on min{' '}
                        {formatINR(c.minOrderAmount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.adminSaveCoupon({ ...c, isActive: !c.isActive });
                          await loadAllAdmin();
                          onDataChanged();
                        }}
                        className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                          c.isActive ? 'bg-brand-50 text-brand-800' : 'bg-canvas text-ink-muted border border-line'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Disabled'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.adminDeleteCoupon(c.id);
                          await loadAllAdmin();
                          onDataChanged();
                        }}
                        className="p-1.5 text-ink-muted hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* BANNERS */}
          {tab === 'banners' && (
            <div className="space-y-5">
              <form onSubmit={handleSaveBanner} className="bg-white border border-line rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Banner headline"
                  value={bnrTitle}
                  onChange={(e) => setBnrTitle(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm"
                />
                <input
                  placeholder="Button label"
                  value={bnrCta}
                  onChange={(e) => setBnrCta(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm"
                />
                <input
                  placeholder="Subtitle"
                  value={bnrSub}
                  onChange={(e) => setBnrSub(e.target.value)}
                  className="px-3 py-2 border border-line rounded-lg text-sm sm:col-span-2"
                />
                <select
                  value={bnrPlacement}
                  onChange={(e) => setBnrPlacement(e.target.value as 'announcement' | 'promo')}
                  className="px-3 py-2 border border-line rounded-lg text-sm"
                >
                  <option value="promo">Homepage Promo Banner</option>
                  <option value="announcement">Top Announcement Bar</option>
                </select>
                {bnrPlacement === 'promo' && (
                  <select
                    value={bnrImage}
                    onChange={(e) => setBnrImage(e.target.value)}
                    className="px-3 py-2 border border-line rounded-lg text-sm"
                  >
                    <option value={STORE_IMAGES.grainsAtta}>Photo: Grains &amp; Atta</option>
                    <option value={STORE_IMAGES.dalSpices}>Photo: Dal &amp; Spices</option>
                    <option value={STORE_IMAGES.oilGhee}>Photo: Oil &amp; Ghee</option>
                    <option value={STORE_IMAGES.teaSnacks}>Photo: Tea &amp; Dry Fruits</option>
                    <option value={STORE_IMAGES.homeDairy}>Photo: Dairy &amp; Home</option>
                  </select>
                )}
                <button type="submit" className="sm:col-span-2 px-5 py-2 rounded-lg bg-brand-700 text-white text-sm font-semibold cursor-pointer w-fit">
                  Add Banner
                </button>
              </form>

              <div className="bg-white border border-line rounded-xl divide-y divide-line">
                {banners.map((b) => (
                  <div key={b.id} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-ink">{b.title}</p>
                      <p className="text-xs text-ink-muted">{b.placement} · {b.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.adminDeleteBanner(b.id);
                        await loadAllAdmin();
                        onDataChanged();
                      }}
                      className="p-1.5 text-ink-muted hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS & LAUNCH READINESS */}
          {tab === 'settings' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveSettings} className="bg-white border border-line rounded-xl p-5 sm:p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-brand-900">Store &amp; Delivery Settings</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-ink-muted">Delivery Charge (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.defaultDeliveryCharge}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, defaultDeliveryCharge: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-line rounded-lg text-sm tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-ink-muted">Free Delivery Above (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.freeDeliveryThreshold}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, freeDeliveryThreshold: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-line rounded-lg text-sm tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-ink-muted">Min Order Amount (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={settingsDraft.minOrderAmount}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, minOrderAmount: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-line rounded-lg text-sm tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-ink-muted">Estimated Delivery Time</label>
                    <input
                      value={settingsDraft.estimatedDeliveryTime}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, estimatedDeliveryTime: e.target.value })}
                      className="w-full px-3 py-2 border border-line rounded-lg text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-ink-muted">WhatsApp Number (with 91)</label>
                    <input
                      value={settingsDraft.whatsappNumber}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })}
                      className="w-full px-3 py-2 border border-line rounded-lg text-sm font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-ink-muted">Support Phone</label>
                    <input
                      value={settingsDraft.supportPhone}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, supportPhone: e.target.value })}
                      className="w-full px-3 py-2 border border-line rounded-lg text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-ink-muted">Support Email</label>
                    <input
                      value={settingsDraft.supportEmail}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })}
                      className="w-full px-3 py-2 border border-line rounded-lg text-sm"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-xs font-medium text-ink-muted">Shop Address</label>
                    <input
                      value={settingsDraft.storeAddress}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, storeAddress: e.target.value })}
                      className="w-full px-3 py-2 border border-line rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-6 text-sm pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsDraft.showSampleNotice}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, showSampleNotice: e.target.checked })}
                    />
                    <span>Show sample-catalog notice on homepage</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsDraft.codEnabled}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, codEnabled: e.target.checked })}
                    />
                    <span>Enable Cash on Delivery orders</span>
                  </label>
                </div>
                <button type="submit" className="px-6 py-2.5 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold cursor-pointer">
                  Save Store Settings
                </button>
              </form>

              <div className="bg-brand-50 border border-line rounded-xl p-5 space-y-2.5 text-sm">
                <h3 className="font-display text-base font-bold text-brand-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-700" />
                  <span>Pre-Launch Checklist (Before Commercial Opening)</span>
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-ink-muted text-xs leading-relaxed">
                  <li>Replace all 42 sample products, MRPs, selling prices, and stock quantities with verified wholesale inventory.</li>
                  <li>Update WhatsApp number, support phone, email, and exact Ambara Chowk shop address above.</li>
                  <li>Connect an external managed PostgreSQL/Supabase or Firebase database for permanent multi-instance persistence when deploying publicly (local server JSON store is active right now because Cloud SQL was skipped).</li>
                  <li>Add FSSAI registration, GST details (if applicable), and review the draft legal policies with local guidance.</li>
                </ul>
              </div>

              {reviews.length > 0 && (
                <div className="bg-white border border-line rounded-xl p-5 space-y-2">
                  <h3 className="font-display text-base font-bold text-brand-900">Verified Reviews ({reviews.length})</h3>
                  <ul className="divide-y divide-line text-xs">
                    {reviews.map((r) => (
                      <li key={r.id} className="py-2 flex justify-between gap-3">
                        <span>
                          <strong>{r.customerName}</strong> ({r.rating}★): {r.comment}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.adminDeleteReview(r.id);
                            await loadAllAdmin();
                            onDataChanged();
                          }}
                          className="text-rose-700 cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
