/**
 * Plain-code input validation, run before any calculation. Catches the obvious
 * nonsense (negative rates, zero/negative tenure, out-of-range scalars) so the
 * engines only ever see sane inputs, and defers mode-specific checks (e.g. a
 * valid sign change for XIRR/IRR) to each mode's own `validate`.
 */

import type {
  FieldConfig,
  Inputs,
  ModeConfig,
  CashFlowRow,
} from './modeConfig/types';

/** Read a scalar numeric field value (0 when absent/non-numeric). */
export function num(inputs: Inputs, key: string): number {
  const v = inputs[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

/** Read a numeric-list field value. */
export function numberList(inputs: Inputs, key: string): number[] {
  const v = inputs[key];
  return Array.isArray(v) ? (v as number[]).filter((n) => typeof n === 'number') : [];
}

/** Read a dated cash-flow list field value. */
export function cashFlowList(inputs: Inputs, key: string): CashFlowRow[] {
  const v = inputs[key];
  return Array.isArray(v) ? (v as CashFlowRow[]) : [];
}

/** True when the series contains both a positive and a negative value. */
export function hasSignChange(amounts: number[]): boolean {
  return amounts.some((a) => a > 0) && amounts.some((a) => a < 0);
}

function isScalar(field: FieldConfig): boolean {
  return (
    field.type === 'currency' ||
    field.type === 'percent' ||
    field.type === 'number'
  );
}

/**
 * Validate all inputs for a mode. Returns the first human-readable error, or
 * null when everything checks out.
 */
export function validateInputs(mode: ModeConfig, inputs: Inputs): string | null {
  for (const field of mode.fields) {
    if (!isScalar(field)) continue;

    const value = inputs[field.key];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return `${field.label} must be a number.`;
    }

    // Rates and percentages may never be negative.
    if (field.type === 'percent' && value < 0) {
      return `${field.label} cannot be negative.`;
    }

    // Respect an explicit minimum (used for tenure > 0, non-negative amounts).
    if (field.min !== undefined && value < field.min) {
      if (field.min === 0) return `${field.label} cannot be negative.`;
      return `${field.label} must be at least ${field.min}.`;
    }
  }

  // Mode-specific checks (e.g. sign change, convergence-prone inputs).
  return mode.validate ? mode.validate(inputs) : null;
}
