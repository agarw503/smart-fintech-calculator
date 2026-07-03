/**
 * Returns hub mode configs: XIRR (dated irregular flows), IRR (evenly spaced),
 * ROI, and Average return (arithmetic mean vs CAGR).
 *
 * XIRR/IRR require a valid sign change and can fail to converge — both are
 * surfaced as inline errors rather than garbage numbers.
 */

import {
  calculateXIRR,
  calculateIRR,
  calculateROI,
  calculateAverageReturn,
} from '../engines/returnsEngine';
import {
  num,
  numberList,
  cashFlowList,
  hasSignChange,
} from '../validation';
import type { ChartPoint, ModeConfig } from './types';

export const returnsModes: ModeConfig[] = [
  {
    id: 'xirr',
    label: 'XIRR',
    description: 'Annualized return for irregular, dated cash flows.',
    fields: [
      {
        key: 'cashFlows',
        label: 'Cash flows',
        type: 'cashflowList',
        helperText: 'Investments negative, redemptions positive. Needs at least one of each.',
        defaultValue: [
          { date: '2020-01-01', amount: -100_000 },
          { date: '2020-07-01', amount: -50_000 },
          { date: '2021-06-01', amount: 40_000 },
          { date: '2023-01-01', amount: 160_000 },
        ],
      },
    ],
    resultCards: [
      { key: 'rate', label: 'XIRR', format: 'rate', emphasis: true },
    ],
    chartType: 'cashflow',
    calculate: (inputs) => {
      const flows = cashFlowList(inputs, 'cashFlows');
      const { rate, converged } = calculateXIRR(
        flows.map((f) => ({ date: new Date(f.date), amount: f.amount })),
      );
      const chartData: ChartPoint[] = flows.map((f) => ({ label: f.date, amount: f.amount }));
      if (!converged) {
        return {
          outputs: {} as Record<string, number>,
          converged,
          chartData,
          error: "Couldn't find a solution for these cash flows.",
        };
      }
      return { outputs: { rate }, converged, chartData };
    },
    validate: (inputs) => {
      const flows = cashFlowList(inputs, 'cashFlows');
      if (flows.length < 2) return 'Enter at least two cash flows.';
      if (!hasSignChange(flows.map((f) => f.amount))) {
        return 'Cash flows need at least one negative and one positive amount.';
      }
      return null;
    },
  },

  {
    id: 'irr',
    label: 'IRR',
    description: 'Internal rate of return for evenly-spaced periods.',
    fields: [
      {
        key: 'cashFlows',
        label: 'Cash flows (per period)',
        type: 'numberList',
        helperText: 'One value per period. First is usually the negative investment.',
        defaultValue: [-100_000, 20_000, 30_000, 40_000, 50_000],
      },
    ],
    resultCards: [
      { key: 'rate', label: 'IRR (per period)', format: 'rate', emphasis: true },
    ],
    chartType: 'cashflow',
    calculate: (inputs) => {
      const flows = numberList(inputs, 'cashFlows');
      const { rate, converged } = calculateIRR(flows);
      const chartData: ChartPoint[] = flows.map((amount, i) => ({ label: i, amount }));
      if (!converged) {
        return {
          outputs: {} as Record<string, number>,
          converged,
          chartData,
          error: "Couldn't find a solution for these cash flows.",
        };
      }
      return { outputs: { rate }, converged, chartData };
    },
    validate: (inputs) => {
      const flows = numberList(inputs, 'cashFlows');
      if (flows.length < 2) return 'Enter at least two cash flows.';
      if (!hasSignChange(flows)) {
        return 'Cash flows need at least one negative and one positive value.';
      }
      return null;
    },
  },

  {
    id: 'roi',
    label: 'ROI',
    description: 'Simple return on investment.',
    fields: [
      { key: 'cost', label: 'Amount invested', type: 'currency', defaultValue: 100_000, min: 0 },
      { key: 'gain', label: 'Amount received', type: 'currency', defaultValue: 150_000, min: 0 },
    ],
    resultCards: [
      { key: 'roi', label: 'ROI', format: 'rate', emphasis: true },
      { key: 'profit', label: 'Net profit', format: 'currency' },
    ],
    chartType: 'none',
    calculate: (inputs) => {
      const cost = num(inputs, 'cost');
      const gain = num(inputs, 'gain');
      const roi = calculateROI(gain, cost);
      return { outputs: { roi, profit: gain - cost } };
    },
    validate: (inputs) => (num(inputs, 'cost') <= 0 ? 'Amount invested must be greater than 0.' : null),
  },

  {
    id: 'average',
    label: 'Average return',
    description: 'Arithmetic mean vs CAGR across a series of period returns.',
    fields: [
      {
        key: 'periodReturns',
        label: 'Period returns (%)',
        type: 'numberList',
        helperText: 'One percentage per period, e.g. 12 for +12%, -8 for −8%.',
        defaultValue: [12, -8, 25, -15, 30],
      },
    ],
    resultCards: [
      { key: 'cagr', label: 'CAGR (geometric)', format: 'rate', emphasis: true },
      { key: 'arithmeticMean', label: 'Arithmetic mean', format: 'rate' },
    ],
    chartType: 'none',
    calculate: (inputs) => {
      const pct = numberList(inputs, 'periodReturns');
      const decimals = pct.map((p) => p / 100);
      const { arithmeticMean, cagr } = calculateAverageReturn(decimals);
      return { outputs: { arithmeticMean, cagr } };
    },
    validate: (inputs) =>
      numberList(inputs, 'periodReturns').length < 1 ? 'Enter at least one period return.' : null,
  },
];
