/**
 * Shared types for the config-driven calculator UI.
 *
 * Each hub (loans / investments / returns) exports an array of `ModeConfig`.
 * The generic form and results components read these configs and render
 * themselves — there is deliberately no bespoke component per mode.
 */

import type { AmortizationRow } from '../engines/loanEngine';

/** How an input field is rendered and coerced. */
export type FieldType =
  | 'currency'
  | 'percent'
  | 'number'
  | 'cashflowList' // repeatable { date, amount } rows (XIRR)
  | 'numberList'; // repeatable numeric rows (IRR, return series)

/** A single dated cash flow row as edited in the UI (date is an ISO string). */
export interface CashFlowRow {
  date: string;
  amount: number;
}

/** The value a field can hold once collected from the form. */
export type FieldValue = number | number[] | CashFlowRow[];

/** A collected set of input values, keyed by field key. */
export type Inputs = Record<string, FieldValue>;

export interface FieldConfig {
  key: string;
  label: string;
  type: FieldType;
  /** Seed value shown when the form first mounts. */
  defaultValue?: FieldValue;
  /** Minimum allowed value (inclusive) for scalar numeric fields. */
  min?: number;
  /** Step for numeric inputs. */
  step?: number;
  /** Short helper text under the field. */
  helperText?: string;
  /** Unit suffix for display (e.g. "years", "months", "/yr"). */
  suffix?: string;
}

/** How a computed output value is formatted in a result card. */
export type ResultFormat =
  | 'currency'
  | 'percent' // value is a percentage number already (e.g. 8.5 → "8.5%")
  | 'rate' // value is a decimal rate (e.g. 0.085 → "8.50%")
  | 'number'
  | 'months'
  | 'years';

export interface ResultCardConfig {
  key: string;
  label: string;
  format: ResultFormat;
  /** Render this card as the primary/highlighted result. */
  emphasis?: boolean;
  /** Optional one-line explanation shown under the value. */
  hint?: string;
}

export type ChartType = 'amortization' | 'growth' | 'cashflow' | 'none';

/** A generic point for the growth/cashflow charts. */
export interface ChartPoint {
  label: string | number;
  [series: string]: string | number;
}

/**
 * The structured result of running a mode's `calculate`. Kept intentionally
 * self-describing (inputs echoed by the caller, named outputs, optional
 * schedule / cash-flow / chart series) so a future AI advisory layer can read
 * it directly as JSON without re-deriving anything.
 */
export interface CalcOutput {
  /** Named numeric outputs, referenced by ResultCardConfig.key. */
  outputs: Record<string, number>;
  /** Amortization schedule, when the mode produces one. */
  schedule?: AmortizationRow[];
  /** Generic series for growth / cash-flow charts. */
  chartData?: ChartPoint[];
  /** True when a numerical solver converged. Absent for closed-form modes. */
  converged?: boolean;
  /** Populated when the calculation could not produce a valid answer. */
  error?: string;
}

export interface ModeConfig {
  id: string;
  label: string;
  /** One-line description of what this mode computes. */
  description?: string;
  fields: FieldConfig[];
  resultCards: ResultCardConfig[];
  chartType: ChartType;
  /** Pure function mapping validated inputs to a structured result. */
  calculate: (inputs: Inputs) => CalcOutput;
  /**
   * Optional mode-specific validation beyond the generic field checks.
   * Returns an error message, or null when the inputs are acceptable.
   */
  validate?: (inputs: Inputs) => string | null;
}

/** The full state object stored per hub page (inputs + structured result). */
export interface CalculationResult {
  hub: string;
  modeId: string;
  inputs: Inputs;
  output: CalcOutput;
  computedAt: string;
}
