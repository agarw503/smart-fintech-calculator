/**
 * Time-Value-of-Money engine: SIP future value, fixed-deposit maturity,
 * compound and simple interest, and a general TVM solver.
 *
 * Sign convention for solveTVM follows the standard cash-flow model: money you
 * pay in (investments) is negative, money you receive (maturity) is positive.
 * The helper functions above it use plain positive magnitudes for convenience.
 */

import { newtonRaphson } from './newtonRaphson';

/**
 * Future value of a recurring monthly investment (SIP).
 *
 * With no step-up this is the closed-form annuity-due:
 *   FV = P · [ ((1+r)^n − 1) / r ] · (1+r),  r = annualRate / 12 / 100
 * "annuity-due" because SIP contributions are made at the start of each month.
 *
 * With a stepUpPercent, the monthly amount increases by that percentage every
 * 12 months, so we accumulate month-by-month.
 */
export function calculateSIPFutureValue(
  monthlyAmount: number,
  annualRate: number,
  months: number,
  stepUpPercent?: number,
): number {
  const r = annualRate / 12 / 100;

  if (!stepUpPercent) {
    if (r === 0) return monthlyAmount * months;
    return (
      monthlyAmount *
      ((Math.pow(1 + r, months) - 1) / r) *
      (1 + r)
    );
  }

  // Step-up SIP: contribution rises by stepUpPercent every completed year.
  let futureValue = 0;
  let contribution = monthlyAmount;
  for (let month = 1; month <= months; month++) {
    // Contribution made at the start of the month, then compounds for the
    // remaining (months - month + 1) months.
    futureValue += contribution * Math.pow(1 + r, months - month + 1);
    if (month % 12 === 0) {
      contribution *= 1 + stepUpPercent / 100;
    }
  }
  return futureValue;
}

/**
 * Fixed-deposit maturity value.
 *   A = P · (1 + r/k)^(k·t),  r = annualRate/100, k = compoundingFrequency/yr.
 * Default k = 4 (quarterly), the norm for most bank FDs.
 */
export function calculateFDMaturity(
  principal: number,
  annualRate: number,
  years: number,
  compoundingFrequency = 4,
): number {
  const r = annualRate / 100;
  const k = compoundingFrequency;
  return principal * Math.pow(1 + r / k, k * years);
}

/**
 * Generic compound interest. Returns both the maturity amount and the interest
 * earned. Same formula as FD maturity; kept separate for a clearer API.
 */
export function calculateCompoundInterest(
  principal: number,
  annualRate: number,
  years: number,
  compoundingFrequency = 1,
): { amount: number; interest: number } {
  const amount = calculateFDMaturity(
    principal,
    annualRate,
    years,
    compoundingFrequency,
  );
  return { amount, interest: amount - principal };
}

/**
 * Simple interest: A = P(1 + r·t).
 */
export function calculateSimpleInterest(
  principal: number,
  annualRate: number,
  years: number,
): { amount: number; interest: number } {
  const interest = (principal * annualRate * years) / 100;
  return { amount: principal + interest, interest };
}

export type SolveFor = 'pv' | 'fv' | 'pmt' | 'rate' | 'n';

export interface SolveTVMInput {
  /** Present value (cash today). Negative = outflow. */
  pv: number;
  /** Future value (cash at the end). */
  fv: number;
  /** Level payment per period. Negative = outflow. */
  pmt: number;
  /** Number of periods. */
  n: number;
  /** Periodic rate as a decimal (e.g. 0.01 for 1% per period). */
  rate: number;
  /** Which variable to solve for; the others are treated as known inputs. */
  solveFor: SolveFor;
  /** true = annuity-due (payments at period start). Default false (ordinary). */
  paymentsAtStart?: boolean;
}

/**
 * Master TVM solver relating pv, fv, pmt, n and rate. Ordinary-annuity
 * convention by default. The governing equation is:
 *
 *   pv·(1+rate)^n + pmt·(1+due·rate)·[((1+rate)^n − 1)/rate] + fv = 0
 *
 * where `due` is 1 for annuity-due, 0 for ordinary. pv/fv/pmt are solved
 * algebraically; rate and n go through Newton-Raphson.
 */
export function solveTVM(
  input: SolveTVMInput,
): { value: number; converged: boolean } {
  const { pv, fv, pmt, n, rate, solveFor, paymentsAtStart = false } = input;
  const due = paymentsAtStart ? 1 : 0;

  // Annuity compounding factor at a given periodic rate.
  const annuityFactor = (r: number, periods: number): number => {
    if (r === 0) return periods;
    return (Math.pow(1 + r, periods) - 1) / r;
  };

  switch (solveFor) {
    case 'fv': {
      const growth = Math.pow(1 + rate, n);
      const fvValue =
        -(pv * growth + pmt * (1 + due * rate) * annuityFactor(rate, n));
      return { value: fvValue, converged: true };
    }

    case 'pv': {
      const growth = Math.pow(1 + rate, n);
      const pvValue =
        -(fv + pmt * (1 + due * rate) * annuityFactor(rate, n)) / growth;
      return { value: pvValue, converged: true };
    }

    case 'pmt': {
      const growth = Math.pow(1 + rate, n);
      const factor = (1 + due * rate) * annuityFactor(rate, n);
      if (factor === 0) return { value: 0, converged: true };
      const pmtValue = -(pv * growth + fv) / factor;
      return { value: pmtValue, converged: true };
    }

    case 'rate': {
      // f(r) = pv·(1+r)^n + pmt·(1+due·r)·annuityFactor + fv
      const f = (r: number): number =>
        pv * Math.pow(1 + r, n) +
        pmt * (1 + due * r) * annuityFactor(r, n) +
        fv;
      const { rate: solved, converged } = newtonRaphson(f, {
        initialGuess: rate || 0.05,
      });
      return { value: solved, converged };
    }

    case 'n': {
      // Solve for the (continuous) number of periods via Newton-Raphson.
      const f = (periods: number): number =>
        pv * Math.pow(1 + rate, periods) +
        pmt * (1 + due * rate) * annuityFactor(rate, periods) +
        fv;
      const { rate: solved, converged } = newtonRaphson(f, {
        initialGuess: n || 10,
      });
      return { value: solved, converged };
    }
  }
}
