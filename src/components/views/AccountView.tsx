import { useEffect, useState } from 'react';
import { LogOut, MapPin, Package, Plus, Star, Trash2, User } from 'lucide-react';
import type { CustomerProfile, Order } from '../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { formatDateTime, formatINR, getOrderStatusStyle } from '../../lib/format.ts';

interface AccountViewProps {
  customer: CustomerProfile | null;
  onAuthSuccess: (customer: CustomerProfile, token: string) => void;
  onCustomerUpdate: (customer: CustomerProfile) => void;
  onLogout: () => void;
  onTrackOrder: (orderId: string, mobile: string) => void;
  onReviewSubmitted: () => void;
}

export function AccountView({
  customer,
  onAuthSuccess,
  onCustomerUpdate,
  onLogout,
  onTrackOrder,
  onReviewSubmitted,
}: AccountViewProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [tab, setTab] = useState<'orders' | 'addresses' | 'profile'>('orders');

  // Auth fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Orders
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Review state
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);

  // Address form
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(customer?.fullName || '');
  const [addrMobile, setAddrMobile] = useState(customer?.mobile || '');
  const [addrLine, setAddrLine] = useState('');
  const [addrVillage, setAddrVillage] = useState('Ambara Chowk');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrPin, setAddrPin] = useState('843127');
  const [addrMsg, setAddrMsg] = useState<string | null>(null);

  // Profile edit
  const [editName, setEditName] = useState(customer?.fullName || '');
  const [editMobile, setEditMobile] = useState(customer?.mobile || '');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!customer) return;
    setEditName(customer.fullName);
    setEditMobile(customer.mobile);
    setAddrName(customer.fullName);
    setAddrMobile(customer.mobile);
    setOrdersLoading(true);
    api
      .getMyOrders()
      .then((res) => setOrders(res.orders))
      .catch(() => setOrders([]))
      .finally(() => setOrdersLoading(false));
  }, [customer]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        const res = await api.loginCustomer({ email, password });
        onAuthSuccess(res.customer, res.token);
      } else {
        const res = await api.registerCustomer({ fullName, email, mobile, password });
        onAuthSuccess(res.customer, res.token);
      }
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrMsg(null);
    try {
      const res = await api.addAddress({
        label: addrLabel,
        fullName: addrName,
        mobile: addrMobile,
        addressLine: addrLine,
        village: addrVillage,
        landmark: addrLandmark,
        pinCode: addrPin,
        isDefault: false,
      });
      onCustomerUpdate(res.customer);
      setAddrLine('');
      setAddrLandmark('');
      setShowAddAddress(false);
      setAddrMsg('Address saved successfully.');
    } catch (err) {
      setAddrMsg(err instanceof Error ? err.message : 'Could not save address.');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      const res = await api.deleteAddress(id);
      onCustomerUpdate(res.customer);
    } catch {
      // ignore
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    try {
      const res = await api.updateProfile({ fullName: editName, mobile: editMobile });
      onCustomerUpdate(res.customer);
      setProfileMsg('Profile updated.');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrderId) return;
    setReviewFeedback(null);
    try {
      await api.submitReview({ orderId: reviewOrderId, rating: reviewRating, comment: reviewComment });
      setReviewFeedback('Thank you! Your verified review is now live.');
      setReviewOrderId(null);
      setReviewComment('');
      onReviewSubmitted();
    } catch (err) {
      setReviewFeedback(err instanceof Error ? err.message : 'Unable to submit review.');
    }
  };

  if (!customer) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-1">
            <h1 className="font-display text-2xl font-bold text-brand-900">
              {authMode === 'login' ? 'Customer Sign In' : 'Create Customer Account'}
            </h1>
            <p className="text-sm text-ink-muted">
              Manage your orders, delivery addresses, and order history privately.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 bg-canvas rounded-lg border border-line">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                authMode === 'login' ? 'bg-white text-brand-900 shadow-sm' : 'text-ink-muted'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                authMode === 'register' ? 'bg-white text-brand-900 shadow-sm' : 'text-ink-muted'
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <>
                <div className="space-y-1">
                  <label htmlFor="acc-name" className="block text-sm font-medium text-ink">
                    Full Name
                  </label>
                  <input
                    id="acc-name"
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand-700"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="acc-mobile" className="block text-sm font-medium text-ink">
                    Mobile Number
                  </label>
                  <input
                    id="acc-mobile"
                    required
                    type="tel"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="10-digit Indian mobile"
                    className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-brand-700"
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <label htmlFor="acc-email" className="block text-sm font-medium text-ink">
                Email Address
              </label>
              <input
                id="acc-email"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand-700"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="acc-pass" className="block text-sm font-medium text-ink">
                Password
              </label>
              <input
                id="acc-pass"
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand-700"
              />
            </div>

            {authError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold cursor-pointer min-h-[46px]"
            >
              {authLoading
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          <p className="text-xs text-ink-muted text-center">
            Guest checkout is also available anytime without creating an account.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-brand-900">Namaste, {customer.fullName}</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            {customer.email} · +91 {customer.mobile}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-line bg-white hover:bg-canvas text-sm font-medium text-ink self-start cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-canvas border border-line rounded-xl w-fit">
        {[
          { id: 'orders' as const, label: 'My Orders', icon: Package },
          { id: 'addresses' as const, label: 'Saved Addresses', icon: MapPin },
          { id: 'profile' as const, label: 'Profile', icon: User },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
              tab === id ? 'bg-white text-brand-900 shadow-sm font-semibold' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {reviewFeedback && (
            <p className="p-3 rounded-lg bg-brand-50 border border-line text-sm text-brand-900">
              {reviewFeedback}
            </p>
          )}
          {ordersLoading ? (
            <p className="text-sm text-ink-muted">Loading your orders...</p>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-line rounded-xl p-10 text-center space-y-2">
              <h2 className="font-display text-lg font-semibold text-ink">No orders yet</h2>
              <p className="text-sm text-ink-muted">Orders placed while signed in will appear here automatically.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order.id} className="bg-white border border-line rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono font-semibold text-brand-900">{order.id}</p>
                      <p className="text-xs text-ink-muted">{formatDateTime(order.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold ${getOrderStatusStyle(order.status).bg} ${getOrderStatusStyle(order.status).text}`}
                      >
                        {order.status}
                      </span>
                      <span className="font-bold text-brand-900 tabular-nums">
                        {formatINR(order.totalAmount)}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {order.items.map((i) => `${i.name} × ${i.quantity}`).join(' · ')}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2 border-t border-line">
                    <button
                      type="button"
                      onClick={() => onTrackOrder(order.id, order.mobile)}
                      className="text-xs font-semibold text-brand-700 hover:underline cursor-pointer"
                    >
                      View Live Tracking
                    </button>
                    {order.status === 'Delivered' && (
                      <button
                        type="button"
                        onClick={() => setReviewOrderId(order.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-accent-600 hover:underline cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>Write Review</span>
                      </button>
                    )}
                  </div>

                  {reviewOrderId === order.id && (
                    <form onSubmit={handleSubmitReview} className="mt-3 pt-3 border-t border-line space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-ink">Rating:</span>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setReviewRating(n)}
                            className={`p-1 cursor-pointer ${n <= reviewRating ? 'text-accent-500' : 'text-line'}`}
                          >
                            <Star className="w-5 h-5 fill-current" />
                          </button>
                        ))}
                      </div>
                      <textarea
                        required
                        minLength={10}
                        rows={2}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share honest feedback about delivery and product quality..."
                        className="w-full px-3 py-2 border border-line rounded-lg text-sm focus:outline-none focus:border-brand-700"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Submit Review
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewOrderId(null)}
                          className="px-4 py-2 rounded-lg border border-line text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {tab === 'addresses' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-brand-900">Saved Delivery Addresses</h2>
            <button
              type="button"
              onClick={() => setShowAddAddress((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Address</span>
            </button>
          </div>
          {addrMsg && <p className="text-xs text-brand-800">{addrMsg}</p>}

          {showAddAddress && (
            <form onSubmit={handleAddAddress} className="bg-white border border-line rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                placeholder="Label (Home, Shop)"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                className="px-3 py-2 border border-line rounded-lg text-sm"
              />
              <input
                required
                placeholder="Recipient name"
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                className="px-3 py-2 border border-line rounded-lg text-sm"
              />
              <input
                required
                maxLength={10}
                placeholder="10-digit mobile"
                value={addrMobile}
                onChange={(e) => setAddrMobile(e.target.value.replace(/\D/g, ''))}
                className="px-3 py-2 border border-line rounded-lg text-sm font-mono"
              />
              <input
                required
                maxLength={6}
                placeholder="PIN Code"
                value={addrPin}
                onChange={(e) => setAddrPin(e.target.value.replace(/\D/g, ''))}
                className="px-3 py-2 border border-line rounded-lg text-sm font-mono"
              />
              <input
                required
                placeholder="Village / Locality"
                value={addrVillage}
                onChange={(e) => setAddrVillage(e.target.value)}
                className="px-3 py-2 border border-line rounded-lg text-sm"
              />
              <input
                placeholder="Landmark"
                value={addrLandmark}
                onChange={(e) => setAddrLandmark(e.target.value)}
                className="px-3 py-2 border border-line rounded-lg text-sm"
              />
              <input
                required
                placeholder="House / Street address"
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                className="sm:col-span-2 px-3 py-2 border border-line rounded-lg text-sm"
              />
              <div className="sm:col-span-2 flex gap-2">
                <button type="submit" className="px-5 py-2 rounded-lg bg-brand-700 text-white text-sm font-semibold cursor-pointer">
                  Save Address
                </button>
                <button type="button" onClick={() => setShowAddAddress(false)} className="px-4 py-2 rounded-lg border border-line text-sm cursor-pointer">
                  Cancel
                </button>
              </div>
            </form>
          )}

          {customer.addresses.length === 0 ? (
            <p className="text-sm text-ink-muted bg-white border border-line rounded-xl p-6">
              No saved addresses yet. Add one for faster Cash on Delivery checkout.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customer.addresses.map((addr) => (
                <div key={addr.id} className="bg-white border border-line rounded-xl p-5 flex justify-between gap-4">
                  <div className="text-sm space-y-1">
                    <p className="font-semibold text-brand-900">
                      {addr.label} · {addr.fullName}
                    </p>
                    <p className="text-ink-muted">{addr.addressLine}, {addr.village}</p>
                    {addr.landmark && <p className="text-xs text-ink-muted">Near {addr.landmark}</p>}
                    <p className="text-xs font-mono text-ink-muted">
                      PIN {addr.pinCode} · +91 {addr.mobile}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="p-2 text-ink-muted hover:text-rose-700 self-start cursor-pointer"
                    aria-label="Delete address"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Profile Tab */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white border border-line rounded-xl p-6 max-w-md space-y-4">
          <div className="space-y-1">
            <label htmlFor="prof-name" className="block text-sm font-medium text-ink">
              Full Name
            </label>
            <input
              id="prof-name"
              required
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="prof-mob" className="block text-sm font-medium text-ink">
              Mobile Number
            </label>
            <input
              id="prof-mob"
              required
              maxLength={10}
              type="tel"
              value={editMobile}
              onChange={(e) => setEditMobile(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm font-mono"
            />
          </div>
          {profileMsg && <p className="text-xs text-brand-800">{profileMsg}</p>}
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold cursor-pointer"
          >
            Update Profile
          </button>
        </form>
      )}
    </div>
  );
}
