import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, MapPin, Search, X } from 'lucide-react';
import type { Product, StoreSettings } from '../../shared/types.ts';
import { formatINR } from '../../lib/format.ts';
import { StoreImage } from '../ui/StoreImage.tsx';

interface UtilityBarProps {
  products: Product[];
  settings: StoreSettings;
  selectedPin: string;
  selectedAreaName: string;
  onOpenLocation: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSubmitSearch: (q: string) => void;
  onSelectProduct: (productId: string) => void;
}

export function UtilityBar({
  products,
  settings,
  selectedPin,
  selectedAreaName,
  onOpenLocation,
  searchQuery,
  onSearchChange,
  onSubmitSearch,
  onSelectProduct,
}: UtilityBarProps) {
  const [focused, setFocused] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [products, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFocused(false);
    onSubmitSearch(searchQuery);
  };

  return (
    <div className="bg-brand-50/70 border-b border-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center gap-3">
        {/* Location Selector */}
        <button
          type="button"
          onClick={onOpenLocation}
          className="inline-flex items-center justify-between lg:justify-start gap-2.5 px-3.5 py-2.5 bg-white border border-line rounded-lg hover:border-brand-700/50 transition-colors cursor-pointer shrink-0 min-h-[44px]"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-brand-700 shrink-0" />
            <span className="text-left min-w-0">
              <span className="block text-[11px] leading-tight text-ink-muted">Delivering to</span>
              <span className="block text-sm font-semibold text-brand-900 truncate max-w-[200px]">
                {selectedAreaName} · <span className="tabular-nums">{selectedPin}</span>
              </span>
            </span>
          </span>
          <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
        </button>

        {/* Search Bar with Live Product Suggestions */}
        <div ref={wrapperRef} className="relative flex-1 min-w-0">
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setFocused(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setFocused(true);
              }}
              placeholder="Search rice, atta, dal, mustard oil, tea, biscuits..."
              className="w-full pl-10 pr-24 py-2.5 bg-white border border-line rounded-lg text-sm text-ink placeholder:text-ink-muted/80 focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-700/15 min-h-[44px]"
              aria-label="Search grocery products"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-16 p-1.5 text-ink-muted hover:text-ink cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 px-3 py-1.5 rounded-md bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Search
            </button>
          </form>

          {focused && searchQuery.trim().length >= 2 && (
            <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-line rounded-xl shadow-lg z-30 overflow-hidden">
              {suggestions.length === 0 ? (
                <div className="p-4 text-sm text-ink-muted">
                  No products matching “{searchQuery.trim()}”. Try searching for rice, dal, oil, or tea.
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {suggestions.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setFocused(false);
                          onSelectProduct(item.id);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-brand-50 transition-colors text-left cursor-pointer"
                      >
                        <div className="w-11 h-11 rounded-md overflow-hidden border border-line shrink-0 bg-canvas">
                          <StoreImage src={item.image} alt={item.name} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">{item.name}</p>
                          <p className="text-xs text-ink-muted truncate">
                            {item.brand} · {item.weight}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold text-brand-900 tabular-nums">
                            {formatINR(item.price)}
                          </p>
                          <p className="text-[11px] text-ink-muted">
                            {item.stock > 0 && item.isAvailable ? 'In stock' : 'Out of stock'}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setFocused(false);
                        onSubmitSearch(searchQuery);
                      }}
                      className="w-full px-4 py-2.5 text-xs font-semibold text-brand-700 hover:bg-brand-50 text-center cursor-pointer"
                    >
                      View all results for “{searchQuery.trim()}”
                    </button>
                  </li>
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Quiet delivery info line */}
        <p className="hidden xl:block text-xs text-ink-muted shrink-0 max-w-[210px] leading-snug">
          Free delivery above{' '}
          <span className="font-semibold text-brand-900 tabular-nums">
            {formatINR(settings.freeDeliveryThreshold)}
          </span>
          <br />
          <span>{settings.estimatedDeliveryTime}</span>
        </p>
      </div>
    </div>
  );
}
