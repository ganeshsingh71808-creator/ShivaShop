import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, ShieldCheck, Tag, Truck } from 'lucide-react';
import type {
  CartItem,
  CartQuote,
  CustomerProfile,
  DeliveryArea,
  Order,
  StoreSettings,
} from '../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { formatDateTime, formatINR } from '../../lib/format.ts';
import { StoreImage } from '../ui/StoreImage.tsx';

interface CheckoutViewProps {
  settings: StoreSettings;
  deliveryAreas: DeliveryArea[];
  customer: CustomerProfile | null;
  cartItems: CartItem[];
  couponCode: string;
  onApplyCoupon: (code: string) => void;
  selectedPin: string;
  selectedAreaName: string;
  onOrderSuccess: (order: Order) => void;
  onBackToShop: () => void;
  onGoTrackOrder: (orderId: string, mobile: string) => void;
}

export function CheckoutView({
  settings,
  deliveryAreas,
  customer,
  cartItems,
  couponCode,
  onApplyCoupon,
  selectedPin,
  selectedAreaName,
  onOrderSuccess,
  onBackToShop,
  onGoTrackOrder,
}: CheckoutViewProps) {
  const defaultAddr = customer?.addresses.find((a) => a.isDefault) ?? customer?.addresses[0];
  const activeAreas = deliveryAreas.filter((a) => a.isActive);

  const [fullName, setFullName] = useState(defaultAddr?.fullName || customer?.fullName || '');
  const [mobile, setMobile] = useState(defaultAddr?.mobile || customer?.mobile || '');
  const [addressLine, setAddressLine] = useState(defaultAddr?.addressLine || '');
  const [village, setVillage] = useState(defaultAddr?.village || selectedAreaName || activeAreas[0]?.name || 'Ambara Chowk');
  const [landmark, setLandmark] = useState(defaultAddr?.landmark || '');
  const [pinCode, setPinCode] = useState(defaultAddr?.pinCode || selectedPin || '843127');
  const [orderNotes, setOrderNotes] = useState('');
  const [couponInput, setCouponInput] = useState(couponCode);

  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (cartItems.length === 0) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    setQuoting(true);
    api
      .quoteCart({
        items: cartItems,
        couponCode,
        pinCode,
        village,
      })
      .then((res) => {
        if (!cancelled) setQuote(res);
      })
      .catch(() => {
        if (!cancelled) setQuote(null);
      })
      .finally(() => {
        if (!cancelled) setQuoting(false);
      });
    return () => {
      cancelled = true;
    };
  }, [cartItems, couponCode, pinCode, village]);

  const applySavedAddress = (addrId: string) => {
    const found = customer?.addresses.find((a) => a.id === addrId);
    if (!found) return;
    setFullName(found.fullName);
    setMobile(found.mobile);
    setAddressLine(found.addressLine);
    setVillage(found.village);
    setLandmark(found.landmark);
    setPinCode(found.pinCode);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { order } = await api.placeOrder({
        customerName: fullName,
        mobile,
        addressLine,
        village,
        landmark,
        pinCode,
        orderNotes,
        couponCode,
        items: cartItems,
      });
      setConfirmedOrder(order);
      onOrderSuccess(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place your order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-line rounded-2xl p-6 sm:p-10 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-brand-900">
                Order Request Received
              </h1>
              <p className="text-sm text-ink-muted mt-1">
                Thank you, {confirmedOrder.customerName}. We have logged your Cash on Delivery order and will confirm
                availability shortly.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-brand-50 border border-line text-sm">
            <div>
              <p className="text-xs text-ink-muted">Order ID</p>
              <p className="font-mono font-semibold text-brand-900 mt-0.5">{confirmedOrder.id}</p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Total Payable (COD)</p>
              <p className="font-bold text-brand-900 tabular-nums mt-0.5">
                {formatINR(confirmedOrder.totalAmount)}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Placed On</p>
              <p className="font-medium text-ink mt-0.5">{formatDateTime(confirmedOrder.createdAt)}</p>
            </div>
          </div>

          <div className="space-y-2 text-sm border-t border-line pt-4">
            <p className="font-semibold text-ink">Delivering To</p>
            <p className="text-ink-muted">
              {confirmedOrder.addressLine}, {confirmedOrder.village}
              {confirmedOrder.landmark ? ` (Near ${confirmedOrder.landmark})` : ''} — PIN{' '}
              <span className="font-mono tabular-nums">{confirmedOrder.pinCode}</span>
            </p>
            <p className="text-ink-muted">Mobile: +91 {confirmedOrder.mobile}</p>
            <p className="text-xs text-brand-800">{confirmedOrder.estimatedDelivery}</p>
          </div>

          <div className="border-t border-line pt-4 space-y-2">
            <p className="text-sm font-semibold text-ink">Items Ordered</p>
            <ul className="divide-y divide-line text-sm">
              {confirmedOrder.items.map((item) => (
                <li key={item.productId} className="py-2 flex items-center justify-between gap-4">
                  <span className="text-ink">
                    {item.name} ({item.weight}) × <span className="tabular-nums font-semibold">{item.quantity}</span>
                  </span>
                  <span className="tabular-nums font-medium text-brand-900">{formatINR(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onGoTrackOrder(confirmedOrder.id, confirmedOrder.mobile)}
              className="px-5 py-3 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold cursor-pointer"
            >
              Track Order Status
            </button>
            <button
              type="button"
              onClick={onBackToShop}
              className="px-5 py-3 rounded-lg border border-line bg-white hover:bg-canvas text-ink text-sm font-semibold cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-brand-900">Your basket is empty</h1>
        <p className="text-sm text-ink-muted">Add groceries to your basket before proceeding to checkout.</p>
        <button
          type="button"
          onClick={onBackToShop}
          className="px-6 py-3 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold cursor-pointer"
        >
          Browse Products
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="border-b border-line pb-4">
        <h1 className="font-display text-3xl font-bold text-brand-900">Checkout</h1>
        <p className="text-sm text-ink-muted mt-1">
          Simple Cash on Delivery order request. Totals are calculated securely on the server.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-8 items-start">
        {/* Form */}
        <form onSubmit={handleSubmitOrder} className="bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-6">
          {customer && customer.addresses.length > 0 && (
            <div className="space-y-2 pb-4 border-b border-line">
              <p className="text-sm font-semibold text-ink">Use a saved address</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {customer.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr.id)}
                    className="p-3 rounded-xl border border-line hover:border-brand-700 text-left text-xs transition-colors cursor-pointer"
                  >
                    <p className="font-semibold text-brand-900">{addr.label} · {addr.fullName}</p>
                    <p className="text-ink-muted truncate mt-0.5">{addr.addressLine}, {addr.village}</p>
                    <p className="text-ink-muted font-mono tabular-nums mt-0.5">PIN {addr.pinCode} · {addr.mobile}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-brand-900">Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="chk-name" className="block text-sm font-medium text-ink">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-700/15"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-mobile" className="block text-sm font-medium text-ink">
                  Mobile Number *
                </label>
                <input
                  id="chk-mobile"
                  required
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-700/15"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="chk-address" className="block text-sm font-medium text-ink">
                Delivery Address (House / Tola / Street) *
              </label>
              <textarea
                id="chk-address"
                required
                rows={2}
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="House number, lane, ward, or nearest shop"
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-700/15"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="chk-village" className="block text-sm font-medium text-ink">
                  Village / Locality *
                </label>
                <input
                  id="chk-village"
                  required
                  list="shiva-villages"
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="e.g. Ambara Chowk"
                  className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-700/15"
                />
                <datalist id="shiva-villages">
                  {activeAreas.map((a) => (
                    <option key={a.id} value={a.name} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-landmark" className="block text-sm font-medium text-ink">
                  Landmark (Optional)
                </label>
                <input
                  id="chk-landmark"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near school, temple, chowk"
                  className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-700/15"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-pin" className="block text-sm font-medium text-ink">
                  PIN Code *
                </label>
                <input
                  id="chk-pin"
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="843127"
                  className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-700/15"
                />
              </div>
            </div>

            {quote?.deliveryMessage && (
              <div
                className={`p-3 rounded-lg text-xs border flex items-start gap-2 ${
                  quote.deliveryEligible
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {quote.deliveryMessage} {quote.deliveryEligible ? `Estimated: ${quote.estimatedDelivery}.` : ''}
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="chk-notes" className="block text-sm font-medium text-ink">
                Order Notes (Optional)
              </label>
              <input
                id="chk-notes"
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Any delivery timing or packing preference"
                className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-700/15"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="pt-4 border-t border-line space-y-3">
            <h2 className="font-display text-lg font-bold text-brand-900">Payment Method</h2>
            <div className="p-4 rounded-xl border border-brand-700 bg-brand-50/70 flex items-start gap-3">
              <Truck className="w-5 h-5 text-brand-700 mt-0.5 shrink-0" />
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold text-brand-900">Cash on Delivery (COD)</p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Pay in cash when your groceries arrive at your home. We do not collect card, UPI PIN, or bank
                  details on this website.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={
              submitting ||
              quoting ||
              !settings.codEnabled ||
              Boolean(quote && (!quote.meetsMinimumOrder || !quote.deliveryEligible || quote.hasStockIssues))
            }
            className="w-full py-3.5 px-6 rounded-lg bg-brand-700 hover:bg-brand-800 disabled:bg-line disabled:text-ink-muted disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer min-h-[48px]"
          >
            {submitting
              ? 'Placing Order...'
              : quote
              ? `Place COD Order · ${formatINR(quote.totalAmount)}`
              : 'Place COD Order'}
          </button>

          <p className="text-xs text-ink-muted flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-brand-700 shrink-0" />
            <span>Only essential delivery contact details are collected.</span>
          </p>
        </form>

        {/* Summary Column */}
        <aside className="bg-white border border-line rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-brand-900">Order Summary</h2>

          {quote ? (
            <>
              <ul className="divide-y divide-line max-h-[300px] overflow-y-auto pr-1">
                {quote.items.map((item) => (
                  <li key={item.productId} className="py-3 flex items-center gap-3 text-sm">
                    <div className="w-12 h-12 rounded-md overflow-hidden border border-line bg-canvas shrink-0">
                      <StoreImage src={item.image} alt={item.name} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-ink truncate">{item.name}</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {item.weight} × {item.quantity}
                      </p>
                      {item.error && <p className="text-xs text-rose-700">{item.error}</p>}
                    </div>
                    <span className="font-semibold text-brand-900 tabular-nums shrink-0">
                      {formatINR(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex gap-2 pt-2 border-t border-line">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon code"
                    className="w-full pl-8 pr-3 py-2 border border-line rounded-lg text-xs font-mono uppercase focus:outline-none focus:border-brand-700"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onApplyCoupon(couponInput.trim().toUpperCase())}
                  className="px-3.5 py-2 rounded-lg border border-line hover:bg-brand-50 text-xs font-semibold text-brand-900 cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {quote.couponError && <p className="text-xs text-rose-700">{quote.couponError}</p>}

              <div className="space-y-2 pt-3 border-t border-line text-sm">
                <div className="flex justify-between text-ink-muted">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-ink">{formatINR(quote.subtotal)}</span>
                </div>
                {quote.discountAmount > 0 && (
                  <div className="flex justify-between text-brand-700">
                    <span>Discount ({quote.appliedCoupon?.code})</span>
                    <span className="tabular-nums">-{formatINR(quote.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-ink-muted">
                  <span>Delivery charge</span>
                  <span className="tabular-nums text-ink">
                    {quote.deliveryCharge === 0 ? 'Free' : formatINR(quote.deliveryCharge)}
                  </span>
                </div>
                <div className="flex justify-between pt-3 border-t border-line font-display font-bold text-lg text-brand-900">
                  <span>Total Amount</span>
                  <span className="tabular-nums">{formatINR(quote.totalAmount)}</span>
                </div>
              </div>

              {!quote.meetsMinimumOrder && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  Minimum order amount is {formatINR(quote.minOrderAmount)}.
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-ink-muted">Calculating order summary...</p>
          )}
        </aside>
      </div>
    </div>
  );
}
