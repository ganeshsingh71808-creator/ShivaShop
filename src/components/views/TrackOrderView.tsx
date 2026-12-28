import { useEffect, useState } from 'react';
import { Check, Package, Search } from 'lucide-react';
import type { Order } from '../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { formatDateTime, formatINR, getOrderStatusStyle, ORDER_STEPS } from '../../lib/format.ts';

interface TrackOrderViewProps {
  initialOrderId?: string;
  initialMobile?: string;
}

export function TrackOrderView({ initialOrderId = '', initialMobile = '' }: TrackOrderViewProps) {
  const [orderId, setOrderId] = useState(initialOrderId);
  const [mobile, setMobile] = useState(initialMobile);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  const performLookup = async (oid: string, mob: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.trackOrder(oid, mob);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderId && initialMobile) {
      performLookup(initialOrderId, initialMobile);
    }
  }, [initialOrderId, initialMobile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(orderId, mobile);
  };

  const activeStepIdx = order ? ORDER_STEPS.indexOf(order.status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="space-y-1.5 text-center max-w-xl mx-auto">
        <h1 className="font-display text-3xl font-bold text-brand-900">Track Your Order</h1>
        <p className="text-sm text-ink-muted">
          Enter your unique Order ID and the 10-digit mobile number used at checkout to check live delivery progress.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-line rounded-2xl p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-4 items-end"
      >
        <div className="space-y-1.5">
          <label htmlFor="trk-id" className="block text-xs font-semibold text-ink-muted">
            Order ID
          </label>
          <input
            id="trk-id"
            required
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value.toUpperCase())}
            placeholder="e.g. SS-20261228-AB12"
            className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm font-mono uppercase focus:outline-none focus:border-brand-700"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="trk-mob" className="block text-xs font-semibold text-ink-muted">
            Mobile Number
          </label>
          <input
            id="trk-mob"
            required
            type="tel"
            maxLength={10}
            value={mobile}
            onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
            placeholder="10-digit number"
            className="w-full px-3.5 py-2.5 border border-line rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-brand-700"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold cursor-pointer min-h-[42px]"
        >
          <Search className="w-4 h-4" />
          <span>{loading ? 'Checking...' : 'Track'}</span>
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 text-center">
          {error}
        </div>
      )}

      {order && (
        <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <p className="text-xs text-ink-muted">Order ID</p>
              <p className="font-mono text-lg font-semibold text-brand-900">{order.id}</p>
              <p className="text-xs text-ink-muted mt-0.5">Placed on {formatDateTime(order.createdAt)}</p>
            </div>
            <div className="text-left sm:text-right">
              <span
                className={`inline-block px-3 py-1 rounded-md text-xs font-semibold ${getOrderStatusStyle(order.status).bg} ${getOrderStatusStyle(order.status).text}`}
              >
                {getOrderStatusStyle(order.status).label}
              </span>
              <p className="text-xs text-ink-muted mt-1">{order.estimatedDelivery}</p>
            </div>
          </div>

          {/* Progress Steps */}
          {order.status !== 'Cancelled' ? (
            <div className="grid grid-cols-5 gap-2">
              {ORDER_STEPS.map((step, idx) => {
                const done = idx <= activeStepIdx;
                return (
                  <div key={step} className="space-y-2 text-center">
                    <div
                      className={`mx-auto w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${
                        done ? 'bg-brand-700 text-white' : 'bg-canvas border border-line text-ink-muted'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : idx + 1}
                    </div>
                    <p className={`text-[11px] sm:text-xs font-medium leading-tight ${done ? 'text-brand-900' : 'text-ink-muted'}`}>
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
              This order was cancelled. Inventory has been returned to store stock.
            </div>
          )}

          {order.deliveryPerson && (
            <p className="text-sm text-brand-900 bg-brand-50 border border-line rounded-lg px-4 py-2.5">
              Assigned Delivery Staff: <strong>{order.deliveryPerson}</strong>
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-line text-sm">
            <div className="space-y-1">
              <p className="font-semibold text-ink">Delivery Address</p>
              <p className="text-ink-muted">{order.customerName}</p>
              <p className="text-ink-muted">
                {order.addressLine}, {order.village}
                {order.landmark ? ` (Near ${order.landmark})` : ''} — {order.pinCode}
              </p>
              <p className="text-ink-muted">Payment: {order.paymentMethod}</p>
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold text-ink">Order Total</p>
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-brand-700">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatINR(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-muted">
                <span>Delivery</span>
                <span className="tabular-nums">{order.deliveryCharge === 0 ? 'Free' : formatINR(order.deliveryCharge)}</span>
              </div>
              <div className="flex justify-between font-bold text-brand-900 pt-1.5 border-t border-line">
                <span>Total Payable</span>
                <span className="tabular-nums">{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2 border-t border-line pt-4">
            <p className="text-sm font-semibold text-ink flex items-center gap-2">
              <Package className="w-4 h-4 text-brand-700" />
              <span>Items ({order.items.length})</span>
            </p>
            <ul className="divide-y divide-line text-sm">
              {order.items.map((item) => (
                <li key={item.productId} className="py-2 flex justify-between gap-4">
                  <span>
                    {item.name} ({item.weight}) × <strong className="tabular-nums">{item.quantity}</strong>
                  </span>
                  <span className="tabular-nums font-medium">{formatINR(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
