import { useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import type { Category, Product } from '../../shared/types.ts';
import { ProductCard } from '../store/ProductCard.tsx';

interface ShopViewProps {
  categories: Category[];
  products: Product[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  searchQuery: string;
  onClearSearch: () => void;
  cartMap: Map<string, number>;
  onAdd: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onOpenProduct: (productId: string) => void;
}

type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

export function ShopView({
  categories,
  products,
  selectedCategoryId,
  onSelectCategory,
  searchQuery,
  onClearSearch,
  cartMap,
  onAdd,
  onUpdateQuantity,
  onOpenProduct,
}: ShopViewProps) {
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [offersOnly, setOffersOnly] = useState(false);

  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategoryId && p.categoryId !== selectedCategoryId) return false;
      if (inStockOnly && (!p.isAvailable || p.stock <= 0)) return false;
      if (offersOnly && !(p.isFeaturedOffer || (p.originalPrice && p.originalPrice > p.price))) return false;
      if (q) {
        const catName = (categoryNameMap.get(p.categoryId) ?? '').toLowerCase();
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          catName.includes(q);
        if (!hit) return false;
      }
      return true;
    });

    switch (sortBy) {
      case 'price-asc':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price-desc':
        return [...list].sort((a, b) => b.price - a.price);
      case 'name-asc':
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
      default:
        return [...list].sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
    }
  }, [products, selectedCategoryId, inStockOnly, offersOnly, searchQuery, sortBy, categoryNameMap]);

  const activeCategory = categories.find((c) => c.id === selectedCategoryId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-3xl font-bold text-brand-900 tracking-tight">
            {activeCategory ? activeCategory.name : 'All Grocery Products'}
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            {activeCategory
              ? activeCategory.description
              : 'Browse our complete catalog of everyday kitchen essentials and household goods.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs text-ink-muted tabular-nums">
            Showing <strong className="text-ink">{filtered.length}</strong> items
          </p>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="px-3 py-2 rounded-lg bg-white border border-line text-sm text-ink focus:outline-none focus:border-brand-700 cursor-pointer"
            aria-label="Sort products"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
        {/* Sidebar Filters */}
        <aside className="space-y-6 lg:sticky lg:top-24">
          <div className="bg-white border border-line rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-900">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter Availability</span>
            </div>
            <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="rounded border-line text-brand-700 focus:ring-brand-700"
              />
              <span>In stock only</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={offersOnly}
                onChange={(e) => setOffersOnly(e.target.checked)}
                className="rounded border-line text-brand-700 focus:ring-brand-700"
              />
              <span>Sample offers only</span>
            </label>
          </div>

          <div className="bg-white border border-line rounded-xl p-3 space-y-1">
            <p className="px-2.5 py-1.5 text-xs font-semibold text-ink-muted">Categories (14)</p>
            <button
              type="button"
              onClick={() => onSelectCategory('')}
              className={`w-full text-left px-2.5 py-2 rounded-lg text-sm transition-colors flex items-center justify-between cursor-pointer ${
                selectedCategoryId === ''
                  ? 'bg-brand-700 text-white font-semibold'
                  : 'text-ink hover:bg-brand-50'
              }`}
            >
              <span>All Products</span>
              <span className="text-xs opacity-75 tabular-nums">{products.length}</span>
            </button>
            <div className="max-h-[420px] overflow-y-auto space-y-0.5 pr-1">
              {categories.map((cat) => {
                const count = products.filter((p) => p.categoryId === cat.id).length;
                const active = selectedCategoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg text-sm transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      active ? 'bg-brand-700 text-white font-semibold' : 'text-ink hover:bg-brand-50'
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    <span className="text-xs opacity-75 tabular-nums shrink-0">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="space-y-4 min-w-0">
          {(searchQuery.trim() || selectedCategoryId || inStockOnly || offersOnly) && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span>Active filters:</span>
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-line text-ink hover:border-brand-700 cursor-pointer"
                >
                  <span>Search: “{searchQuery.trim()}”</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedCategoryId && (
                <button
                  type="button"
                  onClick={() => onSelectCategory('')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-line text-ink hover:border-brand-700 cursor-pointer"
                >
                  <span>{activeCategory?.name}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {(inStockOnly || offersOnly) && (
                <button
                  type="button"
                  onClick={() => {
                    setInStockOnly(false);
                    setOffersOnly(false);
                  }}
                  className="underline text-brand-700 cursor-pointer"
                >
                  Reset toggles
                </button>
              )}
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="bg-white border border-line rounded-xl p-12 text-center space-y-3">
              <h2 className="font-display text-xl font-bold text-ink">No matching groceries found</h2>
              <p className="text-sm text-ink-muted max-w-sm mx-auto">
                Try clearing your search term or switching to another category.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('');
                  onClearSearch();
                  setInStockOnly(false);
                  setOffersOnly(false);
                }}
                className="px-5 py-2.5 rounded-lg bg-brand-700 text-white text-sm font-semibold cursor-pointer"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.map((product) => (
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
      </div>
    </div>
  );
}
