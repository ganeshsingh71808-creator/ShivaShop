import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Minus, Plus, Truck } from 'lucide-react';
import type { Category, Product, StoreSettings } from '../../shared/types.ts';
import { formatINR } from '../../lib/format.ts';
import { ProductCard } from '../store/ProductCard.tsx';
import { StoreImage } from '../ui/StoreImage.tsx';

interface ProductDetailViewProps {
  product: Product;
  category?: Category;
  relatedProducts: Product[];
  settings: StoreSettings;
  cartQuantity: number;
  cartMap: Map<string, number>;
  onBack: () => void;
  onSetCartQuantity: (productId: string, qty: number) => void;
  onAdd: (productId: string) => void;
  onOpenProduct: (productId: string) => void;
  onOpenCart: () => void;
}

export function ProductDetailView({
  product,
  category,
  relatedProducts,
  settings,
  cartQuantity,
  cartMap,
  onBack,
  onSetCartQuantity,
  onAdd,
  onOpenProduct,
  onOpenCart,
}: ProductDetailViewProps) {
  const [selectedQty, setSelectedQty] = useState(cartQuantity > 0 ? cartQuantity : 1);
  const outOfStock = !product.isAvailable || product.stock <= 0;
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-14">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-brand-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to catalog</span>
        </button>
      </div>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
        <div className="bg-white border border-line rounded-2xl overflow-hidden aspect-[4/3]">
          <StoreImage src={product.image} alt={`${product.name} ${product.weight}`} fallbackLabel={product.name} />
        </div>

        <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs text-ink-muted">
              {category?.name || 'Grocery'} · {product.brand} · <span className="font-mono">{product.sku}</span>
            </p>
            <h1 className="font-display text-3xl font-bold text-brand-900 leading-tight">{product.name}</h1>
            <p className="text-sm font-medium text-ink-muted">Pack size: {product.weight}</p>
          </div>

          <div className="flex items-baseline gap-3 pt-2 border-t border-line">
            <span className="font-display text-3xl font-bold text-brand-900 tabular-nums">
              {formatINR(product.price)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-base text-ink-muted line-through tabular-nums">
                  {formatINR(product.originalPrice!)}
                </span>
                <span className="text-sm font-semibold text-accent-600 tabular-nums">
                  Save {formatINR((product.originalPrice ?? 0) - product.price)}
                </span>
              </>
            )}
          </div>

          <div className="text-sm">
            {outOfStock ? (
              <p className="text-rose-700 font-semibold">Out of stock right now</p>
            ) : (
              <p className="text-brand-800 font-medium inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  Available in stock (<span className="tabular-nums">{product.stock}</span> units)
                </span>
              </p>
            )}
          </div>

          <p className="text-sm text-ink-muted leading-relaxed">{product.description}</p>

          {product.isSample && (
            <p className="text-xs text-amber-900 bg-accent-50 border border-accent-200 rounded-lg px-3.5 py-2.5">
              Sample product &amp; sample pricing shown for store testing. Actual selling price and wholesale stock
              are configured by the owner in the Admin Dashboard.
            </p>
          )}

          {!outOfStock ? (
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <div className="inline-flex items-center border border-line rounded-lg overflow-hidden bg-canvas self-start">
                <button
                  type="button"
                  onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                  className="w-11 h-12 flex items-center justify-center hover:bg-white cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center text-sm font-bold tabular-nums">{selectedQty}</span>
                <button
                  type="button"
                  onClick={() => setSelectedQty((q) => Math.min(product.stock, q + 1))}
                  className="w-11 h-12 flex items-center justify-center hover:bg-white cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSetCartQuantity(product.id, selectedQty);
                  onOpenCart();
                }}
                className="flex-1 px-6 py-3 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[48px]"
              >
                {cartQuantity > 0 ? 'Update Basket & View' : `Add ${selectedQty} to Basket · ${formatINR(product.price * selectedQty)}`}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-3 rounded-lg bg-canvas border border-line text-ink-muted text-sm font-semibold cursor-not-allowed"
            >
              Currently Out of Stock
            </button>
          )}

          <div className="pt-4 border-t border-line flex items-start gap-3 text-xs text-ink-muted">
            <Truck className="w-4 h-4 text-brand-700 mt-0.5 shrink-0" />
            <p>
              {settings.estimatedDeliveryTime} across Ambara Chowk &amp; nearby villages. Free delivery on orders
              above {formatINR(settings.freeDeliveryThreshold)}. Cash on Delivery supported.
            </p>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-brand-900">More in {category?.name || 'This Section'}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                categoryName={category?.name}
                cartQuantity={cartMap.get(item.id) ?? 0}
                onAdd={onAdd}
                onUpdateQuantity={onSetCartQuantity}
                onOpenDetail={onOpenProduct}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
