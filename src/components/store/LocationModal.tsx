import { useState } from 'react';
import { CheckCircle2, Clock, MapPin, X } from 'lucide-react';
import type { DeliveryArea } from '../../shared/types.ts';
import { api } from '../../lib/api.ts';

interface LocationModalProps {
  open: boolean;
  onClose: () => void;
  areas: DeliveryArea[];
  selectedPin: string;
  onSelectLocation: (pin: string, areaName: string) => void;
}

export function LocationModal({
  open,
  onClose,
  areas,
  selectedPin,
  onSelectLocation,
}: LocationModalProps) {
  const [pinInput, setPinInput] = useState(selectedPin);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ deliverable: boolean; message: string; etaText: string } | null>(null);

  if (!open) return null;

  const activeAreas = areas.filter((a) => a.isActive);
  const expansionAreas = areas.filter((a) => !a.isActive && a.zone === 'Expansion');

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setChecking(true);
    setResult(null);
    try {
      const res = await api.checkDelivery(pinInput);
      setResult({ deliverable: res.deliverable, message: res.message, etaText: res.etaText });
      if (res.deliverable && res.area) {
        onSelectLocation(res.area.pinCode, res.area.name);
      }
    } catch (err) {
      setResult({
        deliverable: false,
        message: err instanceof Error ? err.message : 'Unable to verify PIN code.',
        etaText: '',
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-brand-950/50 backdrop-blur-[1px]" onClick={onClose} />

      <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-line shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-brand-700" />
            <h2 className="font-display text-lg font-bold text-brand-900">Check Delivery Area</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-line flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
            aria-label="Close delivery area dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <form onSubmit={handleCheck} className="space-y-2.5">
            <label htmlFor="pin-check-input" className="block text-sm font-medium text-ink">
              Enter your 6-digit PIN code
            </label>
            <div className="flex gap-2">
              <input
                id="pin-check-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 843127"
                className="flex-1 px-3.5 py-2.5 border border-line rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-700/15"
              />
              <button
                type="submit"
                disabled={checking || pinInput.length !== 6}
                className="px-5 py-2.5 rounded-lg bg-brand-700 hover:bg-brand-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                {checking ? 'Checking...' : 'Verify'}
              </button>
            </div>
            {result && (
              <div
                className={`p-3 rounded-lg text-sm border ${
                  result.deliverable
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <p className="font-medium">{result.message}</p>
                {result.etaText && <p className="text-xs mt-0.5 opacity-85">{result.etaText}</p>}
              </div>
            )}
          </form>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-ink-muted tracking-wide">
              Currently Delivering
            </h3>
            <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
              {activeAreas.map((area) => (
                <button
                  key={area.id}
                  type="button"
                  onClick={() => {
                    onSelectLocation(area.pinCode, area.name);
                    onClose();
                  }}
                  className="w-full px-4 py-3 bg-white hover:bg-brand-50 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-brand-700 shrink-0" />
                      <span>{area.name}</span>
                    </p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      PIN <span className="font-mono tabular-nums">{area.pinCode}</span> · {area.etaText}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-brand-700 whitespace-nowrap">Select</span>
                </button>
              ))}
            </div>
          </div>

          {expansionAreas.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-ink-muted tracking-wide">
                Planned Expansion — Muzaffarpur City
              </h3>
              <ul className="space-y-2">
                {expansionAreas.map((area) => (
                  <li
                    key={area.id}
                    className="px-4 py-2.5 rounded-lg bg-canvas border border-line flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-ink-muted flex items-center gap-2 min-w-0">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span className="truncate">{area.name}</span>
                    </span>
                    <span className="text-xs font-mono text-ink-muted shrink-0 tabular-nums">
                      {area.pinCode}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
