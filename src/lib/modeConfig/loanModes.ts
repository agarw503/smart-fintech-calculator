/**
 * Loan hub mode configs: EMI, Amortization, Mortgage, Down payment, APR.
 * Each mode maps validated inputs to the loan engine and shapes a structured
 * result (outputs + optional schedule/chart) for the generic UI to render.
 */

import {
  calculateEMI,
  generateAmortizationSchedule,
  calculateMortgage,
  calculateRequiredDownPayment,
  calculateAPR,
} from '../engines/loanEngine';
import { num } from '../validation';
import type { ChartPoint, ModeConfig } from './types';

/** Down-sample a schedule to at most `max` points for a readable chart. */
function sampleSchedule(
  schedule: { month: number; balance: number; principal: number; interest: number }[],
  max = 120,
): ChartPoint[] {
  const step = Math.max(1, Math.ceil(schedule.length / max));
  const points: ChartPoint[] = [];
  for (let i = 0; i < schedule.length; i += step) {
    const row = schedule[i];
    points.push({
      label: row.month,
      balance: Math.round(row.balance),
      principal: Math.round(row.principal),
      interest: Math.round(row.interest),
    });
  }
  // Always include the final row so the balance visibly reaches zero.
  const last = schedule[schedule.length - 1];
  if (last && points[points.length - 1]?.label !== last.month) {
    points.push({
      label: last.month,
      balance: Math.round(last.balance),
      principal: Math.round(last.principal),
      interest: Math.round(last.interest),
    });
  }
  return points;
}

export const loanModes: ModeConfig[] = [
  {
    id: 'emi',
    label: 'EMI',
    description: 'Monthly installment for a loan, with interest breakdown.',
    fields: [
      { key: 'principal', label: 'Loan amount', type: 'currency', defaultValue: 4_500_000, min: 0 },
      { key: 'annualRate', label: 'Interest rate', type: 'percent', defaultValue: 8.5, suffix: '% p.a.' },
      { key: 'tenureYears', label: 'Tenure', type: 'number', defaultValue: 20, min: 1, suffix: 'years' },
    ],
    resultCards: [
      { key: 'emi', label: 'Monthly EMI', format: 'currency', emphasis: true },
      { key: 'totalInterest', label: 'Total interest', format: 'currency' },
      { key: 'totalPayment', label: 'Total payment', format: 'currency' },
    ],
    chartType: 'amortization',
    calculate: (inputs) => {
      const principal = num(inputs, 'principal');
      const annualRate = num(inputs, 'annualRate');
      const months = num(inputs, 'tenureYears') * 12;
      const emi = calculateEMI(principal, annualRate, months);
      const schedule = generateAmortizationSchedule(principal, annualRate, months);
      const totalPayment = schedule.reduce((s, r) => s + r.emi, 0);
      return {
        outputs: {
          emi,
          totalInterest: totalPayment - principal,
          totalPayment,
        },
        schedule,
        chartData: sampleSchedule(schedule),
      };
    },
  },

  {
    id: 'amortization',
    label: 'Amortization',
    description: 'Full month-by-month principal and interest breakdown.',
    fields: [
      { key: 'principal', label: 'Loan amount', type: 'currency', defaultValue: 2_000_000, min: 0 },
      { key: 'annualRate', label: 'Interest rate', type: 'percent', defaultValue: 9, suffix: '% p.a.' },
      { key: 'tenureYears', label: 'Tenure', type: 'number', defaultValue: 15, min: 1, suffix: 'years' },
    ],
    resultCards: [
      { key: 'emi', label: 'Monthly EMI', format: 'currency', emphasis: true },
      { key: 'totalInterest', label: 'Total interest', format: 'currency' },
      { key: 'payments', label: 'Payments', format: 'months' },
    ],
    chartType: 'amortization',
    calculate: (inputs) => {
      const principal = num(inputs, 'principal');
      const annualRate = num(inputs, 'annualRate');
      const months = num(inputs, 'tenureYears') * 12;
      const emi = calculateEMI(principal, annualRate, months);
      const schedule = generateAmortizationSchedule(principal, annualRate, months);
      const totalPayment = schedule.reduce((s, r) => s + r.emi, 0);
      return {
        outputs: {
          emi,
          totalInterest: totalPayment - principal,
          payments: months,
        },
        schedule,
        chartData: sampleSchedule(schedule),
      };
    },
  },

  {
    id: 'mortgage',
    label: 'Mortgage',
    description: 'Total monthly housing payment including taxes and insurance.',
    fields: [
      { key: 'homePrice', label: 'Home price', type: 'currency', defaultValue: 10_000_000, min: 0 },
      { key: 'downPayment', label: 'Down payment', type: 'currency', defaultValue: 2_000_000, min: 0 },
      { key: 'annualRate', label: 'Interest rate', type: 'percent', defaultValue: 8, suffix: '% p.a.' },
      { key: 'tenureYears', label: 'Tenure', type: 'number', defaultValue: 30, min: 1, suffix: 'years' },
      { key: 'propertyTax', label: 'Property tax (annual)', type: 'currency', defaultValue: 120_000, min: 0 },
      { key: 'insurance', label: 'Insurance (annual)', type: 'currency', defaultValue: 24_000, min: 0 },
      { key: 'hoa', label: 'HOA (monthly)', type: 'currency', defaultValue: 0, min: 0 },
      { key: 'pmi', label: 'PMI (monthly)', type: 'currency', defaultValue: 0, min: 0 },
    ],
    resultCards: [
      { key: 'totalMonthlyPayment', label: 'Total monthly payment', format: 'currency', emphasis: true },
      { key: 'principalAndInterest', label: 'Principal & interest', format: 'currency' },
      { key: 'loanAmount', label: 'Loan amount', format: 'currency' },
    ],
    chartType: 'none',
    calculate: (inputs) => {
      const r = calculateMortgage({
        homePrice: num(inputs, 'homePrice'),
        downPayment: num(inputs, 'downPayment'),
        annualRate: num(inputs, 'annualRate'),
        tenureYears: num(inputs, 'tenureYears'),
        propertyTax: num(inputs, 'propertyTax'),
        insurance: num(inputs, 'insurance'),
        hoa: num(inputs, 'hoa'),
        pmi: num(inputs, 'pmi'),
      });
      return {
        outputs: {
          totalMonthlyPayment: r.totalMonthlyPayment,
          principalAndInterest: r.principalAndInterest,
          loanAmount: r.loanAmount,
          taxAndInsurance: r.propertyTaxMonthly + r.insuranceMonthly + r.hoaMonthly + r.pmiMonthly,
        },
      };
    },
    validate: (inputs) =>
      num(inputs, 'downPayment') > num(inputs, 'homePrice')
        ? 'Down payment cannot exceed the home price.'
        : null,
  },

  {
    id: 'downpayment',
    label: 'Down payment',
    description: 'Down payment needed to hit a target loan-to-value ratio.',
    fields: [
      { key: 'homePrice', label: 'Home price', type: 'currency', defaultValue: 10_000_000, min: 0 },
      {
        key: 'targetLTVPercent',
        label: 'Target LTV',
        type: 'percent',
        defaultValue: 80,
        suffix: '%',
        helperText: '80% LTV (20% down) is the usual no-PMI threshold.',
      },
    ],
    resultCards: [
      { key: 'downPayment', label: 'Required down payment', format: 'currency', emphasis: true },
      { key: 'downPaymentPercent', label: 'Down payment', format: 'percent' },
      { key: 'loanAmount', label: 'Loan amount', format: 'currency' },
    ],
    chartType: 'none',
    calculate: (inputs) => {
      const r = calculateRequiredDownPayment({
        homePrice: num(inputs, 'homePrice'),
        targetLTVPercent: num(inputs, 'targetLTVPercent'),
      });
      return {
        outputs: {
          downPayment: r.downPayment,
          downPaymentPercent: r.downPaymentPercent,
          loanAmount: r.loanAmount,
        },
      };
    },
    validate: (inputs) => {
      const ltv = num(inputs, 'targetLTVPercent');
      return ltv <= 0 || ltv > 100 ? 'Target LTV must be between 0 and 100%.' : null;
    },
  },

  {
    id: 'apr',
    label: 'APR',
    description: 'Effective annual rate once up-front fees are included.',
    fields: [
      { key: 'loanAmount', label: 'Loan amount', type: 'currency', defaultValue: 3_000_000, min: 0 },
      { key: 'fees', label: 'Up-front fees', type: 'currency', defaultValue: 60_000, min: 0 },
      { key: 'annualRate', label: 'Nominal rate', type: 'percent', defaultValue: 8.5, suffix: '% p.a.' },
      { key: 'tenureYears', label: 'Tenure', type: 'number', defaultValue: 20, min: 1, suffix: 'years' },
    ],
    resultCards: [
      { key: 'apr', label: 'Effective APR', format: 'percent', emphasis: true, hint: 'Includes financed fees' },
      { key: 'annualRate', label: 'Nominal rate', format: 'percent' },
      { key: 'emi', label: 'Monthly EMI', format: 'currency' },
    ],
    chartType: 'none',
    calculate: (inputs) => {
      const loanAmount = num(inputs, 'loanAmount');
      const fees = num(inputs, 'fees');
      const annualRate = num(inputs, 'annualRate');
      const months = num(inputs, 'tenureYears') * 12;
      const { apr, converged } = calculateAPR({ loanAmount, fees, annualRate, tenureMonths: months });
      const emi = calculateEMI(loanAmount, annualRate, months);
      if (!converged) {
        return {
          outputs: {} as Record<string, number>,
          converged,
          error: "Couldn't find a solution for these inputs. Try adjusting the fees or tenure.",
        };
      }
      return {
        outputs: { apr, annualRate, emi },
        converged,
      };
    },
  },
];
