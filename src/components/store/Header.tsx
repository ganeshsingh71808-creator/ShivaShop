import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { AppView } from '../../shared/types.ts';
import { Logo } from '../ui/Logo.tsx';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_ITEMS: Array<{ view: AppView; label: string }> = [
  { view: 'shop', label: 'Shop' },
  { view: 'offers', label: 'Offers' },
  { view: 'track', label: 'Track Order' },
  { view: 'account', label: 'Account' },
  { view: 'support', label: 'Support' },
];

export function Header({ currentView, onNavigate, cartCount, onOpenCart }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-sm border-b border-line">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="SHIVA SHOP Home"
        >
          <Logo />
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-muted"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'text-brand-900 border-brand-700 font-semibold'
                    : 'border-transparent hover:text-brand-900 hover:border-brand-700/30'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            aria-label={`Open shopping cart with ${cartCount} items`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" strokeWidth={2} />
            <span>Cart</span>
            <span className="tabular-nums text-accent-200 font-semibold">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-line text-ink hover:bg-brand-50 cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-line shadow-lg px-4 py-3">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`text-left px-3 py-3 rounded-lg text-sm font-medium cursor-pointer ${
                currentView === 'home' ? 'bg-brand-50 text-brand-900 font-semibold' : 'text-ink-muted hover:bg-canvas'
              }`}
            >
              Home
            </button>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.view}
                type="button"
                onClick={() => handleNav(item.view)}
                className={`text-left px-3 py-3 rounded-lg text-sm font-medium cursor-pointer ${
                  currentView === item.view
                    ? 'bg-brand-50 text-brand-900 font-semibold'
                    : 'text-ink-muted hover:bg-canvas'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="text-left px-3 py-3 rounded-lg text-sm font-medium text-ink-muted hover:bg-canvas border-t border-line mt-1 pt-3 cursor-pointer"
            >
              Owner Admin Portal
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
