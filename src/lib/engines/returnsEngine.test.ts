import { describe, it, expect } from 'vitest';
import {
  calculateXIRR,
  calculateIRR,
  calculateROI,
  calculateAverageReturn,
} from './returnsEngine';

describe('calculateXIRR', () => {
  it('matches a known irregular cash-flow example (Excel XIRR ~ 37.34%)', () => {
    const { rate, converged } = calculateXIRR([
      { date: new Date('2008-01-01'), amount: -10_000 },
      { date: new Date('2008-03-01'), amount: 2_750 },
      { date: new Date('2008-10-30'), amount: 4_250 },
      { date: new Date('2009-02-15'), amount: 3_250 },
      { date: new Date('2009-04-01'), amount: 2_750 },
    ]);
    expect(converged).toBe(true);
    expect(rate).toBeCloseTo(0.373363, 4);
  });

  it('handles a simple one-year doubling (~100%)', () => {
    const { rate, converged } = calculateXIRR([
      { date: new Date('2020-01-01'), amount: -1_000 },
      { date: new Date('2021-01-01'), amount: 2_000 },
    ]);
    expect(converged).toBe(true);
    expect(rate).toBeCloseTo(1.0, 2);
  });

  it('returns converged:false (no crash) for an all-positive cash-flow set', () => {
    const result = calculateXIRR([
      { date: new Date('2020-01-01'), amount: 1_000 },
      { date: new Date('2021-01-01'), amount: 2_000 },
    ]);
    expect(result.converged).toBe(false);
    expect(Number.isNaN(result.rate)).toBe(true);
  });

  it('returns converged:false for an all-negative cash-flow set', () => {
    const result = calculateXIRR([
      { date: new Date('2020-01-01'), amount: -1_000 },
      { date: new Date('2021-01-01'), amount: -2_000 },
    ]);
    expect(result.converged).toBe(false);
  });
});

describe('calculateIRR', () => {
  it('recovers a flat 10% per-period return', () => {
    // -1000 then five inflows chosen so IRR = 10%.
    const { rate, converged } = calculateIRR([-1000, 1100]);
    expect(converged).toBe(true);
    expect(rate).toBeCloseTo(0.1, 6);
  });

  it('matches XIRR on evenly-spaced annual flows', () => {
    const flows = [-10_000, 3_000, 4_200, 6_800];
    const irr = calculateIRR(flows);
    expect(irr.converged).toBe(true);
    // Same flows one year apart should give the same annual rate under XIRR.
    const xirr = calculateXIRR([
      { date: new Date('2020-01-01'), amount: -10_000 },
      { date: new Date('2021-01-01'), amount: 3_000 },
      { date: new Date('2022-01-01'), amount: 4_200 },
      { date: new Date('2023-01-01'), amount: 6_800 },
    ]);
    expect(xirr.converged).toBe(true);
    // Within ~0.5% — leap years make the day-count differ slightly from IRR.
    expect(irr.rate).toBeCloseTo(xirr.rate, 2);
  });

  it('returns converged:false for a pathological all-positive set', () => {
    expect(calculateIRR([1_000, 2_000, 3_000]).converged).toBe(false);
  });
});

describe('calculateROI', () => {
  it('computes a positive ROI', () => {
    expect(calculateROI(1_500, 1_000)).toBeCloseTo(0.5, 6);
  });

  it('computes a negative ROI on a loss', () => {
    expect(calculateROI(800, 1_000)).toBeCloseTo(-0.2, 6);
  });

  it('throws when cost is zero', () => {
    expect(() => calculateROI(100, 0)).toThrow();
  });
});

describe('calculateAverageReturn', () => {
  it('arithmetic mean equals CAGR for a constant return series', () => {
    const { arithmeticMean, cagr } = calculateAverageReturn([0.1, 0.1, 0.1]);
    expect(arithmeticMean).toBeCloseTo(0.1, 6);
    expect(cagr).toBeCloseTo(0.1, 6);
  });

  it('arithmetic mean exceeds CAGR for a volatile series (volatility drag)', () => {
    // +50% then -50%: arithmetic mean 0%, but you actually lose money (CAGR<0).
    const { arithmeticMean, cagr } = calculateAverageReturn([0.5, -0.5]);
    expect(arithmeticMean).toBeCloseTo(0, 6);
    expect(cagr).toBeLessThan(0);
    expect(arithmeticMean).toBeGreaterThan(cagr);
  });

  it('CAGR reflects true compounded growth (100% then 0% ⇒ ~41.4%)', () => {
    const { cagr } = calculateAverageReturn([1.0, 0.0]);
    // (2 * 1)^(1/2) - 1 = sqrt(2) - 1
    expect(cagr).toBeCloseTo(Math.SQRT2 - 1, 6);
  });
});
