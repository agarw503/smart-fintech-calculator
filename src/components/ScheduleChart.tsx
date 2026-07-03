'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactCurrency, formatResult } from '@/lib/format';
import type { CalcOutput, ModeConfig } from '@/lib/modeConfig/types';

interface ScheduleChartProps {
  mode: ModeConfig;
  output?: CalcOutput;
}

const axisProps = {
  stroke: 'currentColor',
  tick: { fontSize: 12 },
  className: 'text-slate-400',
} as const;

const tooltipStyle = {
  contentStyle: {
    borderRadius: 12,
    border: '1px solid rgb(203 213 225)',
    fontSize: 12,
  },
} as const;

/**
 * Config-driven chart. Reads `mode.chartType` and renders the matching Recharts
 * visualization from the structured output (amortization schedule, growth
 * series, or cash-flow bars). Renders nothing when there's no chart or data.
 */
export function ScheduleChart({ mode, output }: ScheduleChartProps) {
  if (!output || output.error || mode.chartType === 'none') return null;

  const data = output.chartData ?? [];
  if (data.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <h3 className="mb-3 text-sm font-medium text-slate-500">{chartTitle(mode.chartType)}</h3>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {renderChart(mode.chartType, data)}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function chartTitle(type: ModeConfig['chartType']): string {
  switch (type) {
    case 'amortization':
      return 'Outstanding balance over time';
    case 'growth':
      return 'Invested vs projected value';
    case 'cashflow':
      return 'Cash flows';
    default:
      return '';
  }
}

function renderChart(
  type: ModeConfig['chartType'],
  data: CalcOutput['chartData'] & object,
) {
  switch (type) {
    case 'amortization':
      return (
        <AreaChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0f172a" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#0f172a" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
          <XAxis dataKey="label" {...axisProps} label={{ value: 'Month', position: 'insideBottom', offset: -2, fontSize: 11 }} />
          <YAxis {...axisProps} tickFormatter={(v) => formatCompactCurrency(Number(v))} width={60} />
          <Tooltip {...tooltipStyle} formatter={(v) => formatResult(Number(v), 'currency')} labelFormatter={(l) => `Month ${l}`} />
          <Area type="monotone" dataKey="balance" name="Balance" stroke="#0f172a" fill="url(#balanceFill)" strokeWidth={2} />
        </AreaChart>
      );

    case 'growth':
      return (
        <LineChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
          <XAxis dataKey="label" {...axisProps} label={{ value: 'Year', position: 'insideBottom', offset: -2, fontSize: 11 }} />
          <YAxis {...axisProps} tickFormatter={(v) => formatCompactCurrency(Number(v))} width={60} />
          <Tooltip {...tooltipStyle} formatter={(v) => formatResult(Number(v), 'currency')} labelFormatter={(l) => `Year ${l}`} />
          <Line type="monotone" dataKey="invested" name="Invested" stroke="#94a3b8" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="value" name="Value" stroke="#0f172a" strokeWidth={2} dot={false} />
        </LineChart>
      );

    case 'cashflow':
      return (
        <BarChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis {...axisProps} tickFormatter={(v) => formatCompactCurrency(Number(v))} width={60} />
          <Tooltip {...tooltipStyle} formatter={(v) => formatResult(Number(v), 'currency')} />
          <Bar dataKey="amount" name="Amount">
            {data.map((point, i) => (
              <Cell key={i} fill={Number(point.amount) < 0 ? '#f43f5e' : '#10b981'} />
            ))}
          </Bar>
        </BarChart>
      );

    default:
      // Should be unreachable — guarded by the caller.
      return <div />;
  }
}
