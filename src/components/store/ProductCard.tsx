import { Minus, Plus } from 'lucide-react';
import type { Product } from '../../shared/types.ts';
import { formatINR } from '../../lib/format.ts';
import { StoreImage } from '../ui/StoreImage.tsx';

interface ProductCardProps {
  product: Product;
  categoryName?: string;
  cartQuantity: number;
  onAdd: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onOpenDetail: (productId: string) => void;
}

export function ProductCard({
  product,
  categoryName,
  cartQuantity,
  onAdd,
  onUpdateQuantity,
  onOpenDetail,
}: ProductCardProps) {
  const outOfStock = !product.isAvailable || product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= product.lowStockThreshold;
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const savings = hasDiscount ? (product.originalPrice ?? 0) - product.price : 0;

  return (
    <article className="group bg-white border border-line rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onOpenDetail(product.id)}
        className="relative aspect-[4/3] w-full bg-brand-50 overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
      >
        <StoreImage
          src={product.image}
          alt={`${product.name} ${product.weight}`}
          fallbackLabel={product.name}
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
            outOfStock ? 'opacity-55 grayscale' : ''
          }`}
        />
      </button>

      <div className="p-4 flex flex-col flex-1 gap-3">
        <div className="space-y-1 flex-1">
          <div className="flex items-center gap-1.5 text-xs text-ink-muted truncate">
            <span className="truncate">{categoryName || product.brand}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0 tabular-nums">{product.weight}</span>
          </div>

          <button
            type="button"
            onClick={() => onOpenDetail(product.id)}
            className="text-left w-full cursor-pointer focus:outline-none"
          >
            <h3 className="font-display text-[15px] font-semibold leading-snug text-ink group-hover:text-brand-800 transition-colors line-clamp-2">
              {product.name}
            </h3>
          </button>

          <p className="text-xs text-ink-muted truncate">
            {product.brand}
            {product.isSample ? ' · Sample listing' : ''}
          </p>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-line/70">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-base font-bold text-brand-900 tabular-nums">
                {formatINR(product.price)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-ink-muted line-through tabular-nums">
                  {formatINR(product.originalPrice!)}
                </span>
              )}
            </div>
            {hasDiscount ? (
              <span className="text-xs font-semibold text-accent-600 tabular-nums whitespace-nowrap shrink-0">
                Save {formatINR(savings)}
              </span>
            ) : lowStock ? (
              <span className="text-xs font-medium text-amber-700 whitespace-nowrap shrink-0 tabular-nums">
                {product.stock} left
              </span>
            ) : outOfStock ? (
              <span className="text-xs font-medium text-rose-700 whitespace-nowrap shrink-0">
                Out of stock
              </span>
            ) : null}
          </div>

          {outOfStock ? (
            <button
              type="button"
              disabled
              className="w-full py-2.5 px-4 rounded-lg bg-canvas border border-line text-ink-muted text-sm font-medium cursor-not-allowed min-h-[42px]"
            >
              Currently Unavailable
            </button>
          ) : cartQuantity > 0 ? (
            <div className="flex items-center justify-between bg-brand-700 text-white rounded-lg overflow-hidden min-h-[42px]">
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, cartQuantity - 1)}
                className="w-11 h-[42px] flex items-center justify-center hover:bg-brand-800 transition-colors cursor-pointer"
                aria-label={`Decrease quantity of ${product.name}`}
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold tabular-nums">{cartQuantity} in cart</span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(product.id, cartQuantity + 1)}
                disabled={cartQuantity >= product.stock}
                className="w-11 h-[42px] flex items-center justify-center hover:bg-brand-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                aria-label={`Increase quantity of ${product.name}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAdd(product.id)}
              className="w-full py-2.5 px-4 rounded-lg bg-brand-50 hover:bg-brand-700 text-brand-900 hover:text-white border border-brand-700/20 hover:border-brand-700 text-sm font-semibold transition-colors cursor-pointer min-h-[42px]"
            >
              Add to Cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
