'use client';

import { formatResult } from '@/lib/format';
import type { CalcOutput, ModeConfig } from '@/lib/modeConfig/types';

interface ResultsPanelProps {
  mode: ModeConfig;
  /** Validation error from the form layer, if any. Takes priority. */
  validationError?: string | null;
  /** The structured calculation result, when inputs were valid. */
  output?: CalcOutput;
}

/**
 * Renders result cards generically from `mode.resultCards`, or a clear inline
 * message when validation failed or a solver did not converge.
 */
export function ResultsPanel({ mode, validationError, output }: ResultsPanelProps) {
  const message = validationError ?? output?.error;

  if (message) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
      >
        {message}
      </div>
    );
  }

  if (!output) return null;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {mode.resultCards.map((card) => {
        const value = output.outputs[card.key];
        const emphasis = card.emphasis;
        return (
          <div
            key={card.key}
            className={[
              'rounded-xl border p-4',
              emphasis
                ? 'border-slate-900 bg-slate-900 text-white sm:col-span-1 dark:border-white dark:bg-white dark:text-slate-900'
                : 'border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100',
            ].join(' ')}
          >
            <div
              className={[
                'text-xs font-medium uppercase tracking-wide',
                emphasis ? 'text-slate-300 dark:text-slate-500' : 'text-slate-400',
              ].join(' ')}
            >
              {card.label}
            </div>
            <div className="mt-1 text-2xl font-semibold tabular-nums">
              {value === undefined ? '—' : formatResult(value, card.format)}
            </div>
            {card.hint ? (
              <div
                className={[
                  'mt-1 text-xs',
                  emphasis ? 'text-slate-400' : 'text-slate-400',
                ].join(' ')}
              >
                {card.hint}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
