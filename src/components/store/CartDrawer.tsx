import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import type { CartQuote } from '../../shared/types.ts';
import { formatINR } from '../../lib/format.ts';
import { StoreImage } from '../ui/StoreImage.tsx';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  quote: CartQuote | null;
  loading: boolean;
  couponCode: string;
  onApplyCoupon: (code: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onProceedCheckout: () => void;
  onBrowseShop: () => void;
}

export function CartDrawer({
  open,
  onClose,
  quote,
  loading,
  couponCode,
  onApplyCoupon,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedCheckout,
  onBrowseShop,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState(couponCode);

  if (!open) return null;

  const items = quote?.items ?? [];
  const hasItems = items.length > 0;
  const freeProgress =
    quote && quote.freeDeliveryThreshold > 0
      ? Math.min(100, Math.round(((quote.subtotal - quote.discountAmount) / quote.freeDeliveryThreshold) * 100))
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="fixed inset-0 bg-brand-950/45 backdrop-blur-[1px]" onClick={onClose} />

      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <div>
            <h2 className="font-display text-lg font-bold text-brand-900">Your Basket</h2>
            <p className="text-xs text-ink-muted tabular-nums">
              {items.reduce((sum, i) => sum + i.quantity, 0)} items · Cash on Delivery available
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-lg border border-line flex items-center justify-center text-ink-muted hover:text-ink hover:bg-canvas cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Empty State */}
        {!hasItems ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-4">
            <div className="w-16 h-16 rounded-full bg-brand-50 flex items-center justify-center text-brand-700">
              <ShoppingBag className="w-7 h-7" strokeWidth={1.5} />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-semibold text-ink">Your basket is empty</h3>
              <p className="text-sm text-ink-muted max-w-xs">
                Add rice, atta, dal, cooking oil, spices, or daily household essentials to get started.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onBrowseShop();
              }}
              className="mt-1 px-6 py-3 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold cursor-pointer"
            >
              Browse Groceries
            </button>
          </div>
        ) : (
          <>
            {/* Free Delivery Progress */}
            {quote && (
              <div className="px-5 py-3 bg-brand-50 border-b border-line">
                <p className="text-xs font-medium text-brand-900 mb-2">
                  {quote.amountForFreeDelivery > 0 ? (
                    <>
                      Add <span className="font-bold tabular-nums">{formatINR(quote.amountForFreeDelivery)}</span> more
                      for free delivery.
                    </>
                  ) : (
                    <span>You have unlocked free local delivery.</span>
                  )}
                </p>
                <div className="h-1.5 w-full bg-white rounded-full overflow-hidden border border-brand-700/15">
                  <div
                    className="h-full bg-brand-700 transition-all duration-300"
                    style={{ width: `${freeProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Item List */}
            <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-line">
              {items.map((item) => (
                <div key={item.productId} className="py-3.5 flex gap-3">
                  <div className="w-16 h-16 rounded-lg overflow-hidden border border-line bg-canvas shrink-0">
                    <StoreImage src={item.image} alt={item.name} fallbackLabel={item.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink leading-snug line-clamp-2">{item.name}</p>
                        <p className="text-xs text-ink-muted">
                          {item.weight} · <span className="tabular-nums">{formatINR(item.unitPrice)}</span> each
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId)}
                        className="p-1 text-ink-muted hover:text-rose-700 cursor-pointer shrink-0"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {item.error && <p className="text-xs font-medium text-rose-700 mt-1">{item.error}</p>}

                    <div className="flex items-center justify-between mt-2.5">
                      <div className="inline-flex items-center border border-line rounded-lg overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-canvas text-ink cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
                          disabled={item.quantity >= item.stock}
                          className="w-8 h-8 flex items-center justify-center hover:bg-canvas text-ink disabled:opacity-40 cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-brand-900 tabular-nums">
                        {formatINR(item.lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-3 flex justify-end">
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-medium text-ink-muted hover:text-rose-700 cursor-pointer"
                >
                  Clear entire basket
                </button>
              </div>
            </div>

            {/* Footer Summary & Checkout CTA */}
            <div className="border-t border-line bg-canvas/70 px-5 py-4 space-y-3.5">
              {/* Coupon Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onApplyCoupon(couponInput.trim().toUpperCase());
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Coupon code"
                    className="w-full pl-8 pr-3 py-2 bg-white border border-line rounded-lg text-xs font-mono uppercase tracking-wide focus:outline-none focus:border-brand-700"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg border border-brand-700/30 bg-white hover:bg-brand-50 text-xs font-semibold text-brand-900 cursor-pointer whitespace-nowrap"
                >
                  Apply
                </button>
              </form>
              {quote?.couponError && <p className="text-xs text-rose-700">{quote.couponError}</p>}
              {quote?.appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-brand-800">
                  <span>Coupon {quote.appliedCoupon.code} applied</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCouponInput('');
                      onApplyCoupon('');
                    }}
                    className="underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}

              {quote && (
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-ink-muted">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-ink">{formatINR(quote.subtotal)}</span>
                  </div>
                  {quote.discountAmount > 0 && (
                    <div className="flex justify-between text-brand-700">
                      <span>Coupon discount</span>
                      <span className="tabular-nums">-{formatINR(quote.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-ink-muted">
                    <span>Delivery charge</span>
                    <span className="tabular-nums text-ink">
                      {quote.deliveryCharge === 0 ? 'Free' : formatINR(quote.deliveryCharge)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-line font-display font-bold text-base text-brand-900">
                    <span>Total Amount</span>
                    <span className="tabular-nums">{formatINR(quote.totalAmount)}</span>
                  </div>
                </div>
              )}

              {quote && !quote.meetsMinimumOrder && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Minimum order value is {formatINR(quote.minOrderAmount)}. Please add{' '}
                  {formatINR(quote.minOrderAmount - quote.subtotal)} more.
                </p>
              )}

              <button
                type="button"
                disabled={loading || !quote || !quote.meetsMinimumOrder || quote.hasStockIssues}
                onClick={() => {
                  onClose();
                  onProceedCheckout();
                }}
                className="w-full py-3 px-4 rounded-lg bg-brand-700 hover:bg-brand-800 disabled:bg-line disabled:text-ink-muted disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[46px]"
              >
                <span>{loading ? 'Calculating...' : 'Proceed to Checkout'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
