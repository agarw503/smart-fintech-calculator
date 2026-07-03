import { describe, it, expect } from 'vitest';
import {
  calculateSIPFutureValue,
  calculateFDMaturity,
  calculateCompoundInterest,
  calculateSimpleInterest,
  solveTVM,
} from './tvmEngine';

describe('calculateSIPFutureValue', () => {
  it('matches a known reference: 5,000/mo at 12% p.a. for 10 years (annuity due)', () => {
    const fv = calculateSIPFutureValue(5_000, 12, 120);
    expect(fv).toBeCloseTo(1_161_695.38, 0);
  });

  it('falls back to plain sum of contributions at 0% rate', () => {
    expect(calculateSIPFutureValue(5_000, 0, 120)).toBe(600_000);
  });

  it('step-up SIP exceeds a flat SIP of the same starting amount', () => {
    const flat = calculateSIPFutureValue(5_000, 12, 120);
    const stepped = calculateSIPFutureValue(5_000, 12, 120, 10);
    expect(stepped).toBeGreaterThan(flat);
  });

  it('step-up SIP with 0% step-up equals the flat SIP (loop matches closed form)', () => {
    const flat = calculateSIPFutureValue(5_000, 12, 120);
    const stepped = calculateSIPFutureValue(5_000, 12, 120, 0.0000001);
    expect(stepped).toBeCloseTo(flat, 0);
  });
});

describe('calculateFDMaturity', () => {
  it('matches quarterly compounding: 100,000 at 8% for 5 years', () => {
    expect(calculateFDMaturity(100_000, 8, 5, 4)).toBeCloseTo(148_594.7396, 2);
  });

  it('higher compounding frequency yields a higher maturity', () => {
    const quarterly = calculateFDMaturity(100_000, 8, 5, 4);
    const monthly = calculateFDMaturity(100_000, 8, 5, 12);
    expect(monthly).toBeGreaterThan(quarterly);
  });
});

describe('calculateCompoundInterest & calculateSimpleInterest', () => {
  it('compound interest returns amount and interest that reconcile', () => {
    const { amount, interest } = calculateCompoundInterest(100_000, 10, 3, 1);
    expect(amount).toBeCloseTo(133_100, 2); // 100000 * 1.1^3
    expect(interest).toBeCloseTo(33_100, 2);
  });

  it('simple interest is linear in time', () => {
    const { amount, interest } = calculateSimpleInterest(100_000, 10, 3);
    expect(interest).toBe(30_000);
    expect(amount).toBe(130_000);
  });

  it('compound interest exceeds simple interest over multiple years', () => {
    const compound = calculateCompoundInterest(100_000, 10, 5, 1).interest;
    const simple = calculateSimpleInterest(100_000, 10, 5).interest;
    expect(compound).toBeGreaterThan(simple);
  });
});

describe('solveTVM', () => {
  it('solves for FV of a lump sum (pv=-1000, 5%, 10 periods)', () => {
    const { value, converged } = solveTVM({
      pv: -1000,
      fv: 0,
      pmt: 0,
      n: 10,
      rate: 0.05,
      solveFor: 'fv',
    });
    expect(converged).toBe(true);
    expect(value).toBeCloseTo(1000 * Math.pow(1.05, 10), 6); // ~1628.89
  });

  it('round-trips: solve for FV, then recover the original PV', () => {
    const originalPV = -50_000;
    const common = { pmt: -1000, n: 24, rate: 0.01 };

    const { value: fv } = solveTVM({
      ...common,
      pv: originalPV,
      fv: 0,
      solveFor: 'fv',
    });

    const { value: recoveredPV } = solveTVM({
      ...common,
      pv: 0,
      fv,
      solveFor: 'pv',
    });

    expect(recoveredPV).toBeCloseTo(originalPV, 6);
  });

  it('solves for the periodic rate via Newton-Raphson', () => {
    // A 1000 loan repaid with 24 monthly payments of 47.07 ⇒ ~1%/period.
    const { value, converged } = solveTVM({
      pv: 1000,
      fv: 0,
      pmt: -47.07,
      n: 24,
      rate: 0,
      solveFor: 'rate',
    });
    expect(converged).toBe(true);
    expect(value).toBeCloseTo(0.01, 3);
  });

  it('solves for the number of periods via Newton-Raphson', () => {
    // How long for 1000 at 5%/period to grow to ~1628.89? ⇒ 10 periods.
    const { value, converged } = solveTVM({
      pv: -1000,
      fv: 1000 * Math.pow(1.05, 10),
      pmt: 0,
      n: 0,
      rate: 0.05,
      solveFor: 'n',
    });
    expect(converged).toBe(true);
    expect(value).toBeCloseTo(10, 4);
  });
});
