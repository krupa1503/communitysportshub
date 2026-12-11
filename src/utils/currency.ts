import { CurrencyCode } from '../types';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  rateFromINR: number;
  rateNote: string;
  locale: string;
}

export const CURRENCY_CONFIGS: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    label: 'INR (₹)',
    rateFromINR: 1,
    rateNote: 'Base currency',
    locale: 'en-IN',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'USD ($)',
    rateFromINR: 0.012,
    rateNote: '1 INR ≈ $0.012',
    locale: 'en-US',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    label: 'EUR (€)',
    rateFromINR: 0.011,
    rateNote: '1 INR ≈ €0.011',
    locale: 'de-DE',
  },
};

export function formatCurrency(amountINR: number, currency: CurrencyCode): string {
  const cfg = CURRENCY_CONFIGS[currency] || CURRENCY_CONFIGS.INR;
  const converted = amountINR * cfg.rateFromINR;
  if (currency === 'INR') {
    return `${cfg.symbol}${Math.round(converted).toLocaleString('en-IN')}`;
  }
  return `${cfg.symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function formatReadableDate(isoDate: string): string {
  if (!isoDate) return '';
  const dt = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function time24ToHour(time24: string): number {
  const h = parseInt((time24 || '06:00').split(':')[0], 10);
  return Number.isNaN(h) ? 6 : h;
}

export function hourToTime24(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

export function formatHourLabel(time24: string): string {
  const h = time24ToHour(time24);
  if (h === 0 || h === 24) return '12:00 AM';
  if (h === 12) return '12:00 PM';
  if (h > 12) return `${h - 12}:00 PM`;
  return `${h}:00 AM`;
}
