/**
 * Investment hub mode configs: SIP, FD, Compound interest, Simple interest,
 * Savings goal, and Mutual fund. Growth modes emit a year-by-year
 * invested-vs-value series for the growth chart.
 */

import {
  calculateSIPFutureValue,
  calculateFDMaturity,
  calculateCompoundInterest,
  calculateSimpleInterest,
  solveTVM,
} from '../engines/tvmEngine';
import { num } from '../validation';
import type { ChartPoint, ModeConfig } from './types';

/** Year-by-year series of a lump sum compounding at `annualRate`. */
function lumpSumGrowth(
  principal: number,
  annualRate: number,
  years: number,
  frequency: number,
): ChartPoint[] {
  const points: ChartPoint[] = [];
  for (let y = 1; y <= years; y++) {
    points.push({
      label: y,
      invested: Math.round(principal),
      value: Math.round(calculateFDMaturity(principal, annualRate, y, frequency)),
    });
  }
  return points;
}

/** Year-by-year invested-vs-value series for a (optionally stepped-up) SIP. */
function sipGrowth(
  monthly: number,
  annualRate: number,
  years: number,
  stepUpPercent: number,
): ChartPoint[] {
  const points: ChartPoint[] = [];
  for (let y = 1; y <= years; y++) {
    const months = y * 12;
    // Cumulative invested, accounting for annual step-ups.
    let invested = 0;
    let contribution = monthly;
    for (let m = 1; m <= months; m++) {
      invested += contribution;
      if (m % 12 === 0) contribution *= 1 + stepUpPercent / 100;
    }
    points.push({
      label: y,
      invested: Math.round(invested),
      value: Math.round(
        calculateSIPFutureValue(monthly, annualRate, months, stepUpPercent || undefined),
      ),
    });
  }
  return points;
}

export const investmentModes: ModeConfig[] = [
  {
    id: 'sip',
    label: 'SIP',
    description: 'Future value of a monthly systematic investment plan.',
    fields: [
      { key: 'monthlyAmount', label: 'Monthly investment', type: 'currency', defaultValue: 10_000, min: 0 },
      { key: 'annualRate', label: 'Expected return', type: 'percent', defaultValue: 12, suffix: '% p.a.' },
      { key: 'tenureYears', label: 'Tenure', type: 'number', defaultValue: 15, min: 1, suffix: 'years' },
      { key: 'stepUpPercent', label: 'Annual step-up', type: 'percent', defaultValue: 0, suffix: '%', helperText: 'Yearly increase in the monthly amount.' },
    ],
    resultCards: [
      { key: 'futureValue', label: 'Maturity value', format: 'currency', emphasis: true },
      { key: 'invested', label: 'Total invested', format: 'currency' },
      { key: 'gain', label: 'Estimated gain', format: 'currency' },
    ],
    chartType: 'growth',
    calculate: (inputs) => {
      const monthly = num(inputs, 'monthlyAmount');
      const annualRate = num(inputs, 'annualRate');
      const years = num(inputs, 'tenureYears');
      const stepUp = num(inputs, 'stepUpPercent');
      const months = years * 12;
      const futureValue = calculateSIPFutureValue(monthly, annualRate, months, stepUp || undefined);
      const chartData = sipGrowth(monthly, annualRate, years, stepUp);
      const invested = (chartData[chartData.length - 1]?.invested as number) ?? monthly * months;
      return {
        outputs: { futureValue, invested, gain: futureValue - invested },
        chartData,
      };
    },
  },

  {
    id: 'fd',
    label: 'Fixed deposit',
    description: 'Maturity value of a fixed deposit with periodic compounding.',
    fields: [
      { key: 'principal', label: 'Deposit amount', type: 'currency', defaultValue: 500_000, min: 0 },
      { key: 'annualRate', label: 'Interest rate', type: 'percent', defaultValue: 7, suffix: '% p.a.' },
      { key: 'tenureYears', label: 'Tenure', type: 'number', defaultValue: 5, min: 1, suffix: 'years' },
      { key: 'compoundingFrequency', label: 'Compounding / year', type: 'number', defaultValue: 4, min: 1, helperText: '4 = quarterly, 12 = monthly.' },
    ],
    resultCards: [
      { key: 'maturity', label: 'Maturity value', format: 'currency', emphasis: true },
      { key: 'invested', label: 'Principal', format: 'currency' },
      { key: 'interest', label: 'Interest earned', format: 'currency' },
    ],
    chartType: 'growth',
    calculate: (inputs) => {
      const principal = num(inputs, 'principal');
      const annualRate = num(inputs, 'annualRate');
      const years = num(inputs, 'tenureYears');
      const freq = num(inputs, 'compoundingFrequency') || 4;
      const maturity = calculateFDMaturity(principal, annualRate, years, freq);
      return {
        outputs: { maturity, invested: principal, interest: maturity - principal },
        chartData: lumpSumGrowth(principal, annualRate, years, freq),
      };
    },
  },

  {
    id: 'compound',
    label: 'Compound interest',
    description: 'Growth of a lump sum under compound interest.',
    fields: [
      { key: 'principal', label: 'Principal', type: 'currency', defaultValue: 100_000, min: 0 },
      { key: 'annualRate', label: 'Interest rate', type: 'percent', defaultValue: 10, suffix: '% p.a.' },
      { key: 'tenureYears', label: 'Years', type: 'number', defaultValue: 10, min: 1, suffix: 'years' },
      { key: 'compoundingFrequency', label: 'Compounding / year', type: 'number', defaultValue: 1, min: 1, helperText: '1 = annually, 4 = quarterly.' },
    ],
    resultCards: [
      { key: 'amount', label: 'Final amount', format: 'currency', emphasis: true },
      { key: 'invested', label: 'Principal', format: 'currency' },
      { key: 'interest', label: 'Interest earned', format: 'currency' },
    ],
    chartType: 'growth',
    calculate: (inputs) => {
      const principal = num(inputs, 'principal');
      const annualRate = num(inputs, 'annualRate');
      const years = num(inputs, 'tenureYears');
      const freq = num(inputs, 'compoundingFrequency') || 1;
      const { amount, interest } = calculateCompoundInterest(principal, annualRate, years, freq);
      return {
        outputs: { amount, invested: principal, interest },
        chartData: lumpSumGrowth(principal, annualRate, years, freq),
      };
    },
  },

  {
    id: 'simple',
    label: 'Simple interest',
    description: 'Interest earned without compounding.',
    fields: [
      { key: 'principal', label: 'Principal', type: 'currency', defaultValue: 100_000, min: 0 },
      { key: 'annualRate', label: 'Interest rate', type: 'percent', defaultValue: 10, suffix: '% p.a.' },
      { key: 'tenureYears', label: 'Years', type: 'number', defaultValue: 5, min: 1, suffix: 'years' },
    ],
    resultCards: [
      { key: 'amount', label: 'Final amount', format: 'currency', emphasis: true },
      { key: 'invested', label: 'Principal', format: 'currency' },
      { key: 'interest', label: 'Interest earned', format: 'currency' },
    ],
    chartType: 'none',
    calculate: (inputs) => {
      const principal = num(inputs, 'principal');
      const annualRate = num(inputs, 'annualRate');
      const years = num(inputs, 'tenureYears');
      const { amount, interest } = calculateSimpleInterest(principal, annualRate, years);
      return { outputs: { amount, invested: principal, interest } };
    },
  },

  {
    id: 'savings',
    label: 'Savings goal',
    description: 'Monthly deposit needed to reach a target amount.',
    fields: [
      { key: 'targetAmount', label: 'Target amount', type: 'currency', defaultValue: 5_000_000, min: 0 },
      { key: 'annualRate', label: 'Expected return', type: 'percent', defaultValue: 8, suffix: '% p.a.' },
      { key: 'tenureYears', label: 'Time horizon', type: 'number', defaultValue: 10, min: 1, suffix: 'years' },
    ],
    resultCards: [
      { key: 'monthlyDeposit', label: 'Required monthly deposit', format: 'currency', emphasis: true },
      { key: 'totalDeposited', label: 'Total deposited', format: 'currency' },
      { key: 'targetAmount', label: 'Target amount', format: 'currency' },
    ],
    chartType: 'none',
    calculate: (inputs) => {
      const target = num(inputs, 'targetAmount');
      const annualRate = num(inputs, 'annualRate');
      const months = num(inputs, 'tenureYears') * 12;
      const monthlyRate = annualRate / 12 / 100;
      const { value, converged } = solveTVM({
        pv: 0,
        fv: target,
        pmt: 0,
        n: months,
        rate: monthlyRate,
        solveFor: 'pmt',
        paymentsAtStart: true,
      });
      if (!converged) {
        return { outputs: {} as Record<string, number>, converged, error: "Couldn't determine a required deposit for these inputs." };
      }
      const monthlyDeposit = Math.abs(value);
      return {
        outputs: {
          monthlyDeposit,
          totalDeposited: monthlyDeposit * months,
          targetAmount: target,
        },
        converged,
      };
    },
  },

  {
    id: 'mutualfund',
    label: 'Mutual fund',
    description: 'Projected value of a lump-sum mutual fund investment.',
    fields: [
      { key: 'investment', label: 'Investment', type: 'currency', defaultValue: 200_000, min: 0 },
      { key: 'expectedReturn', label: 'Expected return', type: 'percent', defaultValue: 12, suffix: '% p.a.' },
      { key: 'tenureYears', label: 'Holding period', type: 'number', defaultValue: 7, min: 1, suffix: 'years' },
    ],
    resultCards: [
      { key: 'futureValue', label: 'Projected value', format: 'currency', emphasis: true },
      { key: 'invested', label: 'Invested', format: 'currency' },
      { key: 'gain', label: 'Estimated gain', format: 'currency' },
    ],
    chartType: 'growth',
    calculate: (inputs) => {
      const investment = num(inputs, 'investment');
      const annualRate = num(inputs, 'expectedReturn');
      const years = num(inputs, 'tenureYears');
      const futureValue = calculateFDMaturity(investment, annualRate, years, 1);
      return {
        outputs: { futureValue, invested: investment, gain: futureValue - investment },
        chartData: lumpSumGrowth(investment, annualRate, years, 1),
      };
    },
  },
];
