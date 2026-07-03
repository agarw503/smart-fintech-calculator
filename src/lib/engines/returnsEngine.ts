/**
 * Returns engine: XIRR (irregular dated cash flows), IRR (evenly spaced),
 * ROI, and average return (arithmetic mean vs CAGR).
 *
 * Cash-flow sign convention: outflows (investments) are negative, inflows
 * (redemptions, final value) are positive. A valid IRR/XIRR requires at least
 * one sign change; an all-positive or all-negative series has no root and is
 * reported as converged:false rather than crashing.
 */

import { newtonRaphson } from './newtonRaphson';

export interface DatedCashFlow {
  date: Date;
  amount: number;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** True when the series contains both a positive and a negative amount. */
function hasSignChange(amounts: number[]): boolean {
  let sawPositive = false;
  let sawNegative = false;
  for (const a of amounts) {
    if (a > 0) sawPositive = true;
    if (a < 0) sawNegative = true;
    if (sawPositive && sawNegative) return true;
  }
  return false;
}

/**
 * Extended Internal Rate of Return for irregularly-timed cash flows.
 *
 * Solves Σ CFᵢ / (1+r)^((dᵢ − d₀)/365) = 0 for the annual rate r, where d₀ is
 * the earliest date. Returns converged:false (no throw) when the flows have no
 * sign change or Newton-Raphson fails to settle.
 */
export function calculateXIRR(
  cashFlows: DatedCashFlow[],
): { rate: number; converged: boolean } {
  if (cashFlows.length < 2 || !hasSignChange(cashFlows.map((c) => c.amount))) {
    return { rate: NaN, converged: false };
  }

  const sorted = [...cashFlows].sort(
    (a, b) => a.date.getTime() - b.date.getTime(),
  );
  const d0 = sorted[0].date.getTime();
  const years = sorted.map((cf) => (cf.date.getTime() - d0) / MS_PER_DAY / 365);

  // Net present value at annual rate r, with a guard against r ≤ -1.
  const npv = (r: number): number => {
    if (r <= -1) return Number.POSITIVE_INFINITY;
    return sorted.reduce(
      (sum, cf, i) => sum + cf.amount / Math.pow(1 + r, years[i]),
      0,
    );
  };

  const { rate, converged } = newtonRaphson(npv, { initialGuess: 0.1 });

  // A rate at or below -100% is economically meaningless — treat as failure.
  if (!converged || !Number.isFinite(rate) || rate <= -1) {
    return { rate: NaN, converged: false };
  }
  return { rate, converged: true };
}

/**
 * Internal Rate of Return for evenly-spaced periods (no dates needed).
 * Solves Σ CFᵢ / (1+r)^i = 0 with i = 0..n-1.
 */
export function calculateIRR(
  cashFlows: number[],
): { rate: number; converged: boolean } {
  if (cashFlows.length < 2 || !hasSignChange(cashFlows)) {
    return { rate: NaN, converged: false };
  }

  const npv = (r: number): number => {
    if (r <= -1) return Number.POSITIVE_INFINITY;
    return cashFlows.reduce(
      (sum, cf, i) => sum + cf / Math.pow(1 + r, i),
      0,
    );
  };

  const { rate, converged } = newtonRaphson(npv, { initialGuess: 0.1 });

  if (!converged || !Number.isFinite(rate) || rate <= -1) {
    return { rate: NaN, converged: false };
  }
  return { rate, converged: true };
}

/**
 * Return on investment: (gain − cost) / cost, as a decimal.
 * `gain` is the total amount received; `cost` is the amount invested.
 */
export function calculateROI(gain: number, cost: number): number {
  if (cost === 0) throw new Error('cost must be non-zero');
  return (gain - cost) / cost;
}

/**
 * Average return of a series of per-period returns, reported two ways:
 *  - arithmetic mean: simple average of the period returns
 *  - CAGR (geometric mean): (endValue/beginValue)^(1/years) − 1, derived by
 *    compounding the period returns. For volatile series CAGR < arithmetic.
 *
 * Period returns are decimals (0.1 = +10%). `years` defaults to the number of
 * periods (i.e. one period = one year).
 */
export function calculateAverageReturn(
  periodReturns: number[],
  years: number = periodReturns.length,
): { arithmeticMean: number; cagr: number } {
  if (periodReturns.length === 0) {
    return { arithmeticMean: NaN, cagr: NaN };
  }

  const arithmeticMean =
    periodReturns.reduce((s, r) => s + r, 0) / periodReturns.length;

  // Growth of 1 unit compounded through every period return.
  const growthFactor = periodReturns.reduce((acc, r) => acc * (1 + r), 1);
  const cagr =
    growthFactor <= 0 || years <= 0
      ? NaN
      : Math.pow(growthFactor, 1 / years) - 1;

  return { arithmeticMean, cagr };
}
