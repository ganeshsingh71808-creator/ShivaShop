import { ArrowRight, Check, Copy, MapPin, PackageCheck, ShieldCheck, Star, Truck } from 'lucide-react';
import { useState } from 'react';
import type {
  AppView,
  Banner,
  Category,
  Coupon,
  CustomerReview,
  Product,
  StoreSettings,
} from '../../shared/types.ts';
import { formatDate, formatINR } from '../../lib/format.ts';
import { STORE_IMAGES } from '../../lib/images.ts';
import { ProductCard } from '../store/ProductCard.tsx';
import { StoreImage } from '../ui/StoreImage.tsx';

interface HomeViewProps {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  banners: Banner[];
  reviews: CustomerReview[];
  cartMap: Map<string, number>;
  onAdd: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onOpenProduct: (productId: string) => void;
  onSelectCategory: (categoryId: string) => void;
  onNavigate: (view: AppView) => void;
  onOpenLocation: () => void;
  onApplyCoupon: (code: string) => void;
}

export function HomeView({
  settings,
  categories,
  products,
  coupons,
  banners,
  reviews,
  cartMap,
  onAdd,
  onUpdateQuantity,
  onOpenProduct,
  onSelectCategory,
  onNavigate,
  onOpenLocation,
  onApplyCoupon,
}: HomeViewProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name]));

  const bestSellers = products.filter((p) => p.isBestSeller && p.isAvailable).slice(0, 8);
  const offers = products
    .filter((p) => p.isFeaturedOffer || (p.originalPrice && p.originalPrice > p.price))
    .slice(0, 4);
  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4);
  const recommended = products.filter((p) => p.isRecommended).slice(0, 4);
  const promoBanners = banners.filter((b) => b.placement === 'promo' && b.isActive).slice(0, 2);

  const handleCopyCoupon = (code: string) => {
    onApplyCoupon(code);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-8">
      {/* Editorial Hero Banner */}
      <section className="relative bg-brand-950 overflow-hidden">
        <div className="absolute inset-0">
          <StoreImage
            src={STORE_IMAGES.hero}
            alt="Fresh Indian pantry staples arranged on a sunlit stone countertop"
            className="w-full h-full object-cover object-right opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0E271B]/95 via-[#0E271B]/78 to-[#0E271B]/25" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
          <div className="max-w-xl space-y-6">
            <p className="text-xs font-medium tracking-wide text-accent-200">
              Ambara Chowk &amp; nearby villages · Muzaffarpur, Bihar
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-white leading-[1.08] tracking-tight [text-wrap:balance]">
              {settings.tagline}
            </h1>
            <p className="text-base sm:text-lg text-white/85 leading-relaxed max-w-lg">
              Everyday rice, atta, dal, cooking oil, spices, and household essentials sourced from wholesale markets
              and delivered straight from our own stock to your doorstep.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-accent-500 hover:bg-accent-600 text-brand-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap min-h-[46px]"
              >
                <span>Shop Essentials</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenLocation}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/25 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap min-h-[46px]"
              >
                <MapPin className="w-4 h-4 text-accent-200" />
                <span>Check Delivery Area</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/75 pt-2">
              <span>Cash on Delivery</span>
              <span aria-hidden="true">·</span>
              <span>Free delivery above {formatINR(settings.freeDeliveryThreshold)}</span>
              <span aria-hidden="true">·</span>
              <span>Min order {formatINR(settings.minOrderAmount)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Sample Catalog Notice (transparent, honest, non-cluttered) */}
      {settings.showSampleNotice && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 sm:-mt-14 relative z-20">
          <div className="bg-accent-50 border border-accent-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm text-brand-950 shadow-sm">
            <p>
              <strong className="font-semibold">Store Preview Mode:</strong> Products, stock counts, coupons, and
              prices currently shown are <strong className="font-semibold">sample listings</strong> for testing. No
              fake reviews or fabricated sales statistics are displayed.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="text-xs font-semibold text-brand-800 underline underline-offset-2 hover:text-brand-950 whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
            >
              Manage in Admin
            </button>
          </div>
        </div>
      )}

      {/* Shop by Category (all 14 requested categories) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-900 tracking-tight">
              Shop by Category
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              14 everyday grocery sections stocked for your kitchen and home.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="text-sm font-semibold text-brand-700 hover:text-brand-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View all</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
          {categories.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="group bg-white border border-line hover:border-brand-700/50 rounded-xl p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm cursor-pointer flex flex-col gap-2.5"
              >
                <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-brand-50">
                  <StoreImage
                    src={cat.image}
                    alt={cat.name}
                    fallbackLabel={cat.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="px-0.5">
                  <p className="text-[13px] font-semibold text-ink leading-snug group-hover:text-brand-800 line-clamp-2">
                    {cat.name}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-0.5 tabular-nums">{count} items</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Best-Selling Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-900 tracking-tight">
              Best-Selling Products
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              Everyday staples most families keep on their monthly list.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="text-sm font-semibold text-brand-700 hover:text-brand-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Browse all {products.length}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {bestSellers.map((product) => (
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

      {/* Today's Offers & Promotional Banners */}
      <section className="bg-brand-50/70 border-y border-line py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-900 tracking-tight">
                Today&apos;s Offers &amp; Grocery Deals
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                Offers and coupon codes configured directly by {settings.ownerName}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('offers')}
              className="text-sm font-semibold text-brand-700 hover:text-brand-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>All offers &amp; coupons</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Active Promo Banners */}
          {promoBanners.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
              {promoBanners.map((banner, idx) => (
                <div
                  key={banner.id}
                  className={`rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-5 border ${
                    idx === 0
                      ? 'bg-brand-900 text-white border-brand-900'
                      : 'bg-white text-ink border-line'
                  }`}
                >
                  <div className="sm:col-span-3 p-6 sm:p-7 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <h3 className="font-display text-xl font-bold leading-snug">{banner.title}</h3>
                      <p className={`text-sm leading-relaxed ${idx === 0 ? 'text-white/80' : 'text-ink-muted'}`}>
                        {banner.subtitle}
                      </p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          if (banner.ctaCategoryId) {
                            onSelectCategory(banner.ctaCategoryId);
                          } else {
                            onNavigate(banner.ctaTarget);
                          }
                        }}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                          idx === 0
                            ? 'bg-accent-500 hover:bg-accent-600 text-brand-950'
                            : 'bg-brand-700 hover:bg-brand-800 text-white'
                        }`}
                      >
                        <span>{banner.ctaLabel}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {banner.image && (
                    <div className="sm:col-span-2 min-h-[160px] sm:min-h-0">
                      <StoreImage
                        src={banner.image}
                        alt={banner.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Coupons strip */}
          {coupons.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {coupons.map((coupon) => (
                <div
                  key={coupon.id}
                  className="bg-white border border-dashed border-brand-700/40 rounded-xl px-5 py-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="font-display text-base font-bold text-brand-900">{coupon.title}</p>
                    <p className="text-xs text-ink-muted leading-relaxed">{coupon.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(coupon.code)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-50 hover:bg-brand-100 border border-brand-700/20 text-brand-900 font-mono text-xs font-medium shrink-0 cursor-pointer"
                  >
                    <span>{coupon.code}</span>
                    {copiedCode === coupon.code ? (
                      <Check className="w-3.5 h-3.5 text-brand-700" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-brand-700" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Featured discounted products */}
          {offers.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {offers.map((product) => (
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
          )}
        </div>
      </section>

      {/* New Arrivals & Recommended Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-900 tracking-tight">
                New Arrivals
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                Recently added additions to our sample grocery catalog.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {newArrivals.map((product) => (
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
        </div>

        <div className="space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-900 tracking-tight">
                Recommended for Your Kitchen
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                Balanced pantry picks across grains, oils, snacks, and dry fruits.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recommended.map((product) => (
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
        </div>
      </section>

      {/* Why Choose SHIVA SHOP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-line rounded-2xl p-6 sm:p-10 space-y-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-900 tracking-tight">
              Why Choose SHIVA SHOP
            </h2>
            <p className="text-sm sm:text-base text-ink-muted mt-1.5">
              We are an independent local grocery store—not an affiliate link site or third-party marketplace.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-2.5">
              <PackageCheck className="w-6 h-6 text-brand-700" strokeWidth={1.75} />
              <h3 className="font-display text-base font-bold text-ink">Wholesale Direct Sourcing</h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                We purchase our groceries directly from wholesale markets so local households get honest everyday value.
              </p>
            </div>
            <div className="space-y-2.5">
              <ShieldCheck className="w-6 h-6 text-brand-700" strokeWidth={1.75} />
              <h3 className="font-display text-base font-bold text-ink">Our Own Inventory</h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                Stock is tracked directly by our team so you only order items actually packed from our shelves.
              </p>
            </div>
            <div className="space-y-2.5">
              <Truck className="w-6 h-6 text-brand-700" strokeWidth={1.75} />
              <h3 className="font-display text-base font-bold text-ink">Local Home Delivery</h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                Serving Ambara Chowk and nearby villages first, with planned expansion across Muzaffarpur city.
              </p>
            </div>
            <div className="space-y-2.5">
              <MapPin className="w-6 h-6 text-brand-700" strokeWidth={1.75} />
              <h3 className="font-display text-base font-bold text-ink">Cash on Delivery</h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                No risky fake payment gateways—pay simply in cash when your groceries arrive at your doorstep.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Real Customer Reviews (No fake reviews) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-brand-900 tracking-tight">
              Verified Customer Reviews
            </h2>
            <p className="text-sm text-ink-muted mt-1">
              Only buyers with a delivered SHIVA SHOP order can submit a review here.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className="text-sm font-semibold text-brand-700 hover:text-brand-900 cursor-pointer whitespace-nowrap"
          >
            Review a delivered order
          </button>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-white border border-line rounded-xl p-8 sm:p-10 text-center space-y-2.5">
            <div className="inline-flex items-center justify-center gap-1 text-accent-500">
              <Star className="w-5 h-5" />
              <Star className="w-5 h-5" />
              <Star className="w-5 h-5" />
              <Star className="w-5 h-5" />
              <Star className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-semibold text-ink">No customer reviews yet</h3>
            <p className="text-sm text-ink-muted max-w-md mx-auto">
              We never publish fake reviews or invented ratings. Once real orders are delivered in Ambara Chowk,
              verified customer feedback will appear right here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {reviews.map((rev) => (
              <article key={rev.id} className="bg-white border border-line rounded-xl p-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-accent-500" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-xs text-ink-muted">{formatDate(rev.createdAt)}</span>
                </div>
                <p className="text-sm text-ink leading-relaxed">“{rev.comment}”</p>
                <div className="text-xs text-ink-muted pt-2 border-t border-line">
                  <span className="font-semibold text-ink">{rev.customerName}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{rev.village}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="text-brand-700 font-medium">Verified Order</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
