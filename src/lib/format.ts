import type { OrderStatus } from '../shared/types.ts';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const ORDER_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Packed',
  'Out for Delivery',
  'Delivered',
];

export function getOrderStatusStyle(status: OrderStatus): {
  text: string;
  bg: string;
  label: string;
} {
  switch (status) {
    case 'Pending':
      return { text: 'text-amber-800', bg: 'bg-amber-50', label: 'Pending Confirmation' };
    case 'Confirmed':
      return { text: 'text-brand-800', bg: 'bg-brand-50', label: 'Confirmed' };
    case 'Packed':
      return { text: 'text-brand-900', bg: 'bg-brand-100', label: 'Packed' };
    case 'Out for Delivery':
      return { text: 'text-sky-800', bg: 'bg-sky-50', label: 'Out for Delivery' };
    case 'Delivered':
      return { text: 'text-emerald-800', bg: 'bg-emerald-50', label: 'Delivered' };
    case 'Cancelled':
      return { text: 'text-rose-800', bg: 'bg-rose-50', label: 'Cancelled' };
  }
}

export function buildWhatsAppHref(numberRaw: string, message?: string): string {
  const digits = (numberRaw || '').replace(/\D/g, '');
  if (!digits || digits.length < 10) return '#';
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}
