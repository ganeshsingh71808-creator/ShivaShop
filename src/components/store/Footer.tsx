import { Mail, MapPin, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import type { AppView, StoreSettings } from '../../shared/types.ts';
import { buildWhatsAppHref } from '../../lib/format.ts';
import { Logo } from '../ui/Logo.tsx';

interface FooterProps {
  settings: StoreSettings;
  onNavigate: (view: AppView, tab?: string) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const waHref = buildWhatsAppHref(
    settings.whatsappNumber,
    'Namaste SHIVA SHOP, I have a question about grocery delivery.',
  );

  return (
    <footer className="bg-brand-950 text-white/90 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand Column */}
        <div className="space-y-4">
          <Logo inverted />
          <p className="text-sm text-white/75 leading-relaxed">
            {settings.tagline} Independent neighborhood grocery store owned by {settings.ownerName}. We source directly
            from wholesale markets, hold our own stock, and deliver straight to your doorstep.
          </p>
          <p className="text-xs text-accent-200">
            Serving {settings.baseLocation}.
            <br />
            Expanding next to {settings.expansionLocation}.
          </p>
        </div>

        {/* Store Navigation */}
        <div className="space-y-3">
          <h3 className="font-display text-sm font-semibold text-white">Shop & Account</h3>
          <ul className="space-y-2.5 text-sm text-white/75">
            <li>
              <button type="button" onClick={() => onNavigate('shop')} className="hover:text-white cursor-pointer">
                All Grocery Products
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('offers')} className="hover:text-white cursor-pointer">
                Today&apos;s Offers & Coupons
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('track')} className="hover:text-white cursor-pointer">
                Track Your Order
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('account')} className="hover:text-white cursor-pointer">
                My Orders & Addresses
              </button>
            </li>
          </ul>
        </div>

        {/* Support & Policies */}
        <div className="space-y-3">
          <h3 className="font-display text-sm font-semibold text-white">Customer Policies</h3>
          <ul className="space-y-2.5 text-sm text-white/75">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('support', 'about')}
                className="hover:text-white cursor-pointer"
              >
                About Us
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('support', 'faq')}
                className="hover:text-white cursor-pointer"
              >
                Frequently Asked Questions
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('support', 'delivery')}
                className="hover:text-white cursor-pointer"
              >
                Delivery Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('support', 'refund')}
                className="hover:text-white cursor-pointer"
              >
                Refund & Cancellation Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('support', 'privacy')}
                className="hover:text-white cursor-pointer"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('support', 'terms')}
                className="hover:text-white cursor-pointer"
              >
                Terms & Conditions
              </button>
            </li>
          </ul>
        </div>

        {/* Contact Info */}
        <div className="space-y-3">
          <h3 className="font-display text-sm font-semibold text-white">Contact SHIVA SHOP</h3>
          <ul className="space-y-3 text-sm text-white/75">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 mt-0.5 text-accent-500 shrink-0" />
              <span>{settings.storeAddress}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-accent-500 shrink-0" />
              <span>{settings.supportPhone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-accent-500 shrink-0" />
              <span>{settings.supportEmail}</span>
            </li>
          </ul>
          <p className="text-xs text-white/60">{settings.businessHours}</p>
          {waHref !== '#' && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-1 px-4 py-2 rounded-lg bg-brand-700 hover:bg-brand-600 text-white text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Message on WhatsApp</span>
            </a>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
          <p>
            © {new Date().getFullYear()} {settings.brandName} · Owned by {settings.ownerName} · Ambara Chowk,
            Muzaffarpur, Bihar.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-1.5 text-white/75 hover:text-white transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Owner Admin Dashboard</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
