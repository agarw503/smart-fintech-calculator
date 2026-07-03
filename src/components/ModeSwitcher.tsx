'use client';

import type { ModeConfig } from '@/lib/modeConfig/types';

interface ModeSwitcherProps {
  modes: ModeConfig[];
  activeId: string;
  onSelect: (id: string) => void;
}

/**
 * Horizontal tab strip for switching calculation modes. Presentational only —
 * the parent hub owns the active mode (mirrored in the `?mode=` query param).
 */
export function ModeSwitcher({ modes, activeId, onSelect }: ModeSwitcherProps) {
  return (
    <div
      role="tablist"
      aria-label="Calculation mode"
      className="flex flex-wrap gap-2"
    >
      {modes.map((mode) => {
        const active = mode.id === activeId;
        return (
          <button
            key={mode.id}
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(mode.id)}
            className={[
              'rounded-full px-4 py-2 text-sm font-medium transition-colors',
              active
                ? 'bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700',
            ].join(' ')}
          >
            {mode.label}
          </button>
        );
      })}
    </div>
  );
}
