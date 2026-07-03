import { describe, it, expect } from 'vitest';
import {
  calculateEMI,
  generateAmortizationSchedule,
  calculateMortgage,
  calculateDownPayment,
  calculateRequiredDownPayment,
  calculateAPR,
} from './loanEngine';

describe('calculateEMI', () => {
  it('matches a known reference: 4,500,000 at 8.5% p.a. for 20 years', () => {
    const emi = calculateEMI(4_500_000, 8.5, 240);
    expect(emi).toBeCloseTo(39052.0455, 2);
  });

  it('degenerates to straight-line principal / n at 0% interest', () => {
    expect(calculateEMI(120_000, 0, 12)).toBe(10_000);
  });

  it('throws on non-positive tenure', () => {
    expect(() => calculateEMI(100_000, 10, 0)).toThrow();
  });
});

describe('generateAmortizationSchedule', () => {
  const principal = 4_500_000;
  const rate = 8.5;
  const months = 240;
  const schedule = generateAmortizationSchedule(principal, rate, months);

  it('has one row per month', () => {
    expect(schedule).toHaveLength(months);
    expect(schedule[0].month).toBe(1);
    expect(schedule[months - 1].month).toBe(months);
  });

  it('repays the whole principal (sum of principal portions = loan amount)', () => {
    const totalPrincipal = schedule.reduce((s, row) => s + row.principal, 0);
    expect(totalPrincipal).toBeCloseTo(principal, 2);
  });

  it('sum of interest portions equals EMI*n − principal (total interest)', () => {
    const emi = calculateEMI(principal, rate, months);
    const totalInterest = schedule.reduce((s, row) => s + row.interest, 0);
    // Total interest reconciles with total-paid minus principal, within the
    // final-row rounding correction (~ a fraction of one EMI).
    expect(totalInterest).toBeCloseTo(emi * months - principal, 0);
  });

  it('ends at a zero balance', () => {
    expect(schedule[months - 1].balance).toBe(0);
  });

  it('shifts from interest-heavy to principal-heavy over time', () => {
    const first = schedule[0];
    const last = schedule[months - 1];
    expect(first.interest).toBeGreaterThan(first.principal);
    expect(last.principal).toBeGreaterThan(last.interest);
  });
});

describe('calculateMortgage', () => {
  it('adds escrow items to principal & interest', () => {
    const result = calculateMortgage({
      homePrice: 500_000,
      downPayment: 100_000,
      annualRate: 6,
      tenureYears: 30,
      propertyTax: 6_000, // annual → 500/mo
      insurance: 1_200, // annual → 100/mo
      hoa: 250, // monthly
      pmi: 0,
    });
    expect(result.loanAmount).toBe(400_000);
    // P&I on 400k @ 6% for 30y is a well-known ~2398.20.
    expect(result.principalAndInterest).toBeCloseTo(2398.2, 1);
    expect(result.propertyTaxMonthly).toBe(500);
    expect(result.insuranceMonthly).toBe(100);
    expect(result.totalMonthlyPayment).toBeCloseTo(
      result.principalAndInterest + 500 + 100 + 250,
      6,
    );
  });
});

describe('down payment helpers', () => {
  it('derives down payment from a target loan amount', () => {
    const r = calculateDownPayment({ homePrice: 500_000, targetLoanAmount: 400_000 });
    expect(r.downPayment).toBe(100_000);
    expect(r.downPaymentPercent).toBeCloseTo(20, 6);
  });

  it('defaults to 20% down (80% LTV, the no-PMI threshold)', () => {
    const r = calculateRequiredDownPayment({ homePrice: 500_000 });
    expect(r.loanAmount).toBe(400_000);
    expect(r.downPayment).toBe(100_000);
    expect(r.downPaymentPercent).toBe(20);
  });

  it('honours a custom target LTV', () => {
    const r = calculateRequiredDownPayment({ homePrice: 500_000, targetLTVPercent: 90 });
    expect(r.loanAmount).toBe(450_000);
    expect(r.downPayment).toBe(50_000);
    expect(r.downPaymentPercent).toBe(10);
  });
});

describe('calculateAPR', () => {
  it('equals the nominal rate when there are no fees', () => {
    const { apr, converged } = calculateAPR({
      loanAmount: 300_000,
      fees: 0,
      annualRate: 7,
      tenureMonths: 360,
    });
    expect(converged).toBe(true);
    expect(apr).toBeCloseTo(7, 6);
  });

  it('is strictly greater than the nominal rate when fees > 0', () => {
    const nominal = 7;
    const { apr, converged } = calculateAPR({
      loanAmount: 300_000,
      fees: 6_000,
      annualRate: nominal,
      tenureMonths: 360,
    });
    expect(converged).toBe(true);
    expect(apr).toBeGreaterThan(nominal);
  });

  it('grows APR as fees grow', () => {
    const base = calculateAPR({ loanAmount: 300_000, fees: 3_000, annualRate: 7, tenureMonths: 360 });
    const more = calculateAPR({ loanAmount: 300_000, fees: 9_000, annualRate: 7, tenureMonths: 360 });
    expect(more.apr).toBeGreaterThan(base.apr);
  });
});
