import { useState } from 'react';
import { Check, Copy, Tag } from 'lucide-react';
import type { Banner, Category, Coupon, Product, StoreSettings } from '../../shared/types.ts';
import { formatINR } from '../../lib/format.ts';
import { ProductCard } from '../store/ProductCard.tsx';
import { StoreImage } from '../ui/StoreImage.tsx';

interface OffersViewProps {
  settings: StoreSettings;
  coupons: Coupon[];
  banners: Banner[];
  products: Product[];
  categories: Category[];
  cartMap: Map<string, number>;
  onAdd: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onOpenProduct: (productId: string) => void;
  onApplyCoupon: (code: string) => void;
}

export function OffersView({
  settings,
  coupons,
  banners,
  products,
  categories,
  cartMap,
  onAdd,
  onUpdateQuantity,
  onOpenProduct,
  onApplyCoupon,
}: OffersViewProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name]));

  const offerProducts = products.filter(
    (p) => p.isFeaturedOffer || (p.originalPrice && p.originalPrice > p.price),
  );
  const promoBanners = banners.filter((b) => b.placement === 'promo' && b.isActive);

  const handleApply = (code: string) => {
    onApplyCoupon(code);
    if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
      <div className="border-b border-line pb-5 space-y-1">
        <h1 className="font-display text-3xl font-bold text-brand-900 tracking-tight">Offers &amp; Grocery Deals</h1>
        <p className="text-sm text-ink-muted">
          Only discounts and coupons configured by {settings.ownerName} in the SHIVA SHOP Admin Dashboard are applied
          at checkout.
        </p>
      </div>

      {/* Coupons */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-brand-900">Active Coupon Codes</h2>
        {coupons.length === 0 ? (
          <p className="text-sm text-ink-muted bg-white border border-line rounded-xl p-6">
            No coupon codes are currently active. Check back soon or contact the store directly.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="bg-white border border-dashed border-brand-700/40 rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <p className="text-xs text-ink-muted font-medium flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-brand-700" />
                    <span>{c.isFestivalOffer ? 'Festival / Special Offer' : 'Minimum Order Offer'}</span>
                  </p>
                  <h3 className="font-display text-lg font-bold text-brand-900">{c.title}</h3>
                  <p className="text-sm text-ink-muted leading-relaxed">{c.description}</p>
                  <p className="text-xs text-ink-muted tabular-nums pt-1">
                    Discount:{' '}
                    <strong className="text-ink">
                      {c.discountType === 'flat' ? formatINR(c.discountValue) : `${c.discountValue}%`}
                    </strong>
                    {c.maxDiscount ? ` (up to ${formatINR(c.maxDiscount)})` : ''} · Min order{' '}
                    <strong className="text-ink">{formatINR(c.minOrderAmount)}</strong>
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-line">
                  <span className="font-mono text-sm font-semibold text-brand-900 tracking-wide">{c.code}</span>
                  <button
                    type="button"
                    onClick={() => handleApply(c.code)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    {copied === c.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied === c.code ? 'Applied to Basket' : 'Copy & Apply'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Banners */}
      {promoBanners.length > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {promoBanners.map((b) => (
            <div key={b.id} className="bg-white border border-line rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-5">
              <div className="sm:col-span-3 p-6 flex flex-col justify-center gap-2">
                <h3 className="font-display text-lg font-bold text-brand-900">{b.title}</h3>
                <p className="text-sm text-ink-muted">{b.subtitle}</p>
              </div>
              {b.image && (
                <div className="sm:col-span-2 min-h-[140px]">
                  <StoreImage src={b.image} alt={b.title} />
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Discounted Products */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-brand-900">Featured Grocery Deals (Sample)</h2>
          <p className="text-xs text-ink-muted tabular-nums">{offerProducts.length} items</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {offerProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              categoryName={categoryNameMap.get(product.categoryId)}
              cartQuantity={cartMap.get(product.id) ?? 0}
              onAdd={onAdd}
              onUpdateQuantity={onUpdateQuantity}
              onOpenDetail={onOpenProduct}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
