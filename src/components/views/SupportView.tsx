import { useEffect, useState } from 'react';
import { ChevronDown, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { StoreSettings } from '../../shared/types.ts';
import { buildWhatsAppHref, formatINR } from '../../lib/format.ts';

export type SupportTab = 'contact' | 'about' | 'faq' | 'delivery' | 'refund' | 'privacy' | 'terms';

interface SupportViewProps {
  settings: StoreSettings;
  initialTab?: string;
}

const SUPPORT_TABS: Array<{ id: SupportTab; label: string }> = [
  { id: 'contact', label: 'Contact Us' },
  { id: 'about', label: 'About Us' },
  { id: 'faq', label: 'FAQ' },
  { id: 'delivery', label: 'Delivery Policy' },
  { id: 'refund', label: 'Refund & Cancellation' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms & Conditions' },
];

export function SupportView({ settings, initialTab }: SupportViewProps) {
  const validInitial = SUPPORT_TABS.some((t) => t.id === initialTab)
    ? (initialTab as SupportTab)
    : 'contact';
  const [tab, setTab] = useState<SupportTab>(validInitial);
  const [openFaq, setOpenFaq] = useState<number>(0);

  useEffect(() => {
    if (initialTab && SUPPORT_TABS.some((t) => t.id === initialTab)) {
      setTab(initialTab as SupportTab);
    }
  }, [initialTab]);

  const faqs = [
    {
      q: 'Where does SHIVA SHOP currently deliver?',
      a: `We start by delivering to ${settings.baseLocation}. Our planned next phase expands to ${settings.expansionLocation}. Use the location checker at the top of the page to verify your PIN code.`,
    },
    {
      q: 'How do I pay for my grocery order?',
      a: 'We currently accept Cash on Delivery (COD) only. Simply pay in cash when your groceries arrive at your doorstep. We never ask for card numbers or UPI PINs online.',
    },
    {
      q: 'What are the delivery charges and minimum order value?',
      a: `Minimum order value is ${formatINR(settings.minOrderAmount)}. Orders below ${formatINR(settings.freeDeliveryThreshold)} carry a delivery fee of ${formatINR(settings.defaultDeliveryCharge)}. Orders above ${formatINR(settings.freeDeliveryThreshold)} qualify for free local delivery.`,
    },
    {
      q: 'Is SHIVA SHOP an affiliate website or marketplace?',
      a: 'No. SHIVA SHOP is our own independent grocery store owned by Shivam. We purchase groceries directly from wholesale markets, manage our own stock, and deliver orders directly to you.',
    },
    {
      q: 'How can I cancel or change an order?',
      a: 'You can contact SHIVA SHOP via phone or WhatsApp with your Order ID before your order is packed or dispatched for delivery.',
    },
  ];

  const waHref = buildWhatsAppHref(
    settings.whatsappNumber,
    'Namaste SHIVA SHOP, I need help with an order.',
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="border-b border-line pb-5 space-y-1">
        <h1 className="font-display text-3xl font-bold text-brand-900">Support &amp; Store Policies</h1>
        <p className="text-sm text-ink-muted">
          Information about {settings.brandName}, local delivery, customer care, and legal policy drafts to review
          before public commercial launch.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
        <nav className="bg-white border border-line rounded-xl p-2 space-y-0.5" aria-label="Support sections">
          {SUPPORT_TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer ${
                tab === item.id ? 'bg-brand-700 text-white font-semibold' : 'text-ink hover:bg-brand-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <article className="bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-ink-muted">
          {tab === 'contact' && (
            <>
              <h2 className="font-display text-2xl font-bold text-brand-900">Contact Us</h2>
              <p>
                Reach out to {settings.ownerName} and the SHIVA SHOP team for order confirmation, bulk household
                requests, or delivery inquiries.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-canvas border border-line space-y-1.5">
                  <p className="font-semibold text-ink flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-brand-700" /> Store Location
                  </p>
                  <p>{settings.storeAddress}</p>
                </div>
                <div className="p-4 rounded-xl bg-canvas border border-line space-y-1.5">
                  <p className="font-semibold text-ink flex items-center gap-2">
                    <Phone className="w-4 h-4 text-brand-700" /> Phone &amp; Hours
                  </p>
                  <p>{settings.supportPhone}</p>
                  <p className="text-xs">{settings.businessHours}</p>
                </div>
                <div className="p-4 rounded-xl bg-canvas border border-line space-y-1.5">
                  <p className="font-semibold text-ink flex items-center gap-2">
                    <Mail className="w-4 h-4 text-brand-700" /> Email
                  </p>
                  <p>{settings.supportEmail}</p>
                </div>
                <div className="p-4 rounded-xl bg-brand-50 border border-brand-700/20 space-y-2">
                  <p className="font-semibold text-brand-900 flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-brand-700" /> WhatsApp Support
                  </p>
                  <p className="text-xs">Configurable by the owner in Admin Dashboard → Settings.</p>
                  {waHref !== '#' && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold"
                    >
                      Open WhatsApp Chat
                    </a>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'about' && (
            <>
              <h2 className="font-display text-2xl font-bold text-brand-900">About SHIVA SHOP</h2>
              <p>
                SHIVA SHOP is an independent online grocery retail and home delivery store founded by{' '}
                <strong className="text-ink">{settings.ownerName}</strong> in{' '}
                <strong className="text-ink">Ambara Chowk, Muzaffarpur, Bihar</strong>.
              </p>
              <p>
                We buy our grocery inventory directly from wholesale markets, maintain our own stock, accept orders
                straight through this website, and deliver directly to households in Ambara Chowk and nearby
                villages. As operations mature, we plan to expand delivery coverage across Muzaffarpur city.
              </p>
              <p>
                We operate honestly—no affiliate redirects, no hidden marketplace commissions, no fake reviews, and
                transparent Cash on Delivery.
              </p>
            </>
          )}

          {tab === 'faq' && (
            <>
              <h2 className="font-display text-2xl font-bold text-brand-900">Frequently Asked Questions</h2>
              <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
                {faqs.map((item, idx) => (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-ink hover:bg-canvas cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {openFaq === idx && (
                      <div className="px-5 pb-4 text-sm text-ink-muted leading-relaxed">{item.a}</div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'delivery' && (
            <>
              <h2 className="font-display text-2xl font-bold text-brand-900">Delivery Policy</h2>
              <p>
                Orders placed for active delivery zones ({settings.baseLocation}) are processed during business hours
                ({settings.businessHours}). Standard estimated delivery time is{' '}
                <strong className="text-ink">{settings.estimatedDeliveryTime}</strong>.
              </p>
              <p>
                Minimum order value: <strong className="text-ink">{formatINR(settings.minOrderAmount)}</strong>.
                Standard delivery charge: <strong className="text-ink">{formatINR(settings.defaultDeliveryCharge)}</strong>.
                Free delivery applies automatically on orders of{' '}
                <strong className="text-ink">{formatINR(settings.freeDeliveryThreshold)}</strong> or more after discounts.
              </p>
            </>
          )}

          {tab === 'refund' && (
            <>
              <h2 className="font-display text-2xl font-bold text-brand-900">Refund &amp; Cancellation Policy</h2>
              <p>
                Because orders are Cash on Delivery, you can request cancellation free of charge before your order
                moves to &ldquo;Out for Delivery&rdquo; status by calling or messaging the store with your Order ID.
              </p>
              <p>
                If any item arrives damaged, expired, or different from what was ordered, please notify us at the
                doorstep or within 24 hours of delivery for a replacement or full cash adjustment.
              </p>
              <p className="text-xs text-amber-900 bg-accent-50 border border-accent-200 rounded-lg p-3">
                Owner Note: Review and customize this draft policy to match your exact local return rules before
                public commercial launch.
              </p>
            </>
          )}

          {tab === 'privacy' && (
            <>
              <h2 className="font-display text-2xl font-bold text-brand-900">Privacy Policy</h2>
              <p>
                SHIVA SHOP collects only the information needed to fulfill and deliver your grocery order: full name,
                mobile number, delivery address, village/locality, landmark, PIN code, and optional order notes. If
                you create an account, your email and password (stored securely as a salted hash) are saved for order
                history access.
              </p>
              <p>
                We never sell customer information to third parties, and we do not collect sensitive banking or card
                details.
              </p>
              <p className="text-xs text-amber-900 bg-accent-50 border border-accent-200 rounded-lg p-3">
                Owner Note: Consult local legal guidance regarding India&apos;s DPDP Act requirements prior to public
                commercial launch.
              </p>
            </>
          )}

          {tab === 'terms' && (
            <>
              <h2 className="font-display text-2xl font-bold text-brand-900">Terms &amp; Conditions</h2>
              <p>
                By placing an order on SHIVA SHOP, you agree to provide accurate delivery contact details and pay the
                confirmed Cash on Delivery total upon receipt of the order. Prices and stock availability may change
                based on wholesale market supply before an order is confirmed.
              </p>
              <p>
                Sample catalog listings shown during store setup are strictly for demonstration and testing until
                replaced with verified live inventory by the store owner.
              </p>
              <p className="text-xs text-amber-900 bg-accent-50 border border-accent-200 rounded-lg p-3">
                Owner Note: Add your GST/FSSAI registration numbers and finalized legal terms before public launch.
              </p>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
