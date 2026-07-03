/**
 * Display formatting helpers. The app treats INR (₹) as its display currency
 * for consistency with the reference calculations; swapping locale/currency
 * here would re-theme the whole UI.
 */

import type { ResultFormat } from './modeConfig/types';

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

/** Format a computed output value according to its result-card format. */
export function formatResult(value: number, format: ResultFormat): string {
  if (!Number.isFinite(value)) return '—';
  switch (format) {
    case 'currency':
      return currency.format(value);
    case 'percent':
      // Value is already a percentage number (e.g. 8.5 → "8.5%").
      return `${number.format(value)}%`;
    case 'rate':
      // Value is a decimal rate (e.g. 0.085 → "8.50%").
      return `${(value * 100).toFixed(2)}%`;
    case 'months':
      return `${Math.round(value)} months`;
    case 'years':
      return `${number.format(value)} years`;
    case 'number':
    default:
      return number.format(value);
  }
}

/** Compact currency for axis ticks (e.g. 1,200,000 → "₹12L"). */
export function formatCompactCurrency(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1e7) return `₹${(value / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `₹${(value / 1e5).toFixed(1)}L`;
  if (abs >= 1e3) return `₹${(value / 1e3).toFixed(1)}K`;
  return `₹${value}`;
}
