'use client';

import { useCallback, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ModeSwitcher } from './ModeSwitcher';
import { CalculatorForm } from './CalculatorForm';
import { ResultsPanel } from './ResultsPanel';
import { ScheduleChart } from './ScheduleChart';
import { validateInputs } from '@/lib/validation';
import { hubModes, type HubKey } from '@/lib/modeConfig';
import type {
  CalcOutput,
  CalculationResult,
  Inputs,
  ModeConfig,
} from '@/lib/modeConfig/types';

interface HubClientProps {
  /** Which hub's configs to load (kept serializable across the RSC boundary). */
  hub: HubKey;
  /** Mode id from the `?mode=` query param (falls back to the first mode). */
  initialModeId?: string;
}

/** Seed a mode's input values from its field defaults (arrays deep-copied). */
function initValues(mode: ModeConfig): Inputs {
  const values: Inputs = {};
  for (const field of mode.fields) {
    const dflt = field.defaultValue;
    if (Array.isArray(dflt)) {
      values[field.key] = dflt.map((row) =>
        typeof row === 'object' ? { ...row } : row,
      ) as Inputs[string];
    } else if (typeof dflt === 'number') {
      values[field.key] = dflt;
    } else {
      values[field.key] = field.type === 'cashflowList' || field.type === 'numberList' ? [] : 0;
    }
  }
  return values;
}

/**
 * Client-side controller for a hub page. Owns the active mode (mirrored to the
 * URL), per-mode input state, and the live calculation. The full
 * `CalculationResult` is kept in state — nothing reads it yet, but it is shaped
 * for a future AI advisory layer to consume directly.
 */
export function HubClient({ hub, initialModeId }: HubClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const modes = hubModes[hub];

  const startId = modes.some((m) => m.id === initialModeId)
    ? (initialModeId as string)
    : modes[0].id;

  const [activeId, setActiveId] = useState(startId);
  const [valuesByMode, setValuesByMode] = useState<Record<string, Inputs>>(() =>
    Object.fromEntries(modes.map((m) => [m.id, initValues(m)])),
  );

  const activeMode = modes.find((m) => m.id === activeId) ?? modes[0];
  const values = valuesByMode[activeMode.id];

  const selectMode = useCallback(
    (id: string) => {
      setActiveId(id);
      // Mirror the active mode into the URL without scrolling the page.
      router.replace(`${pathname}?mode=${id}`, { scroll: false });
    },
    [pathname, router],
  );

  const handleFieldChange = useCallback(
    (key: string, value: Inputs[string]) => {
      setValuesByMode((prev) => ({
        ...prev,
        [activeMode.id]: { ...prev[activeMode.id], [key]: value },
      }));
    },
    [activeMode.id],
  );

  // Live validation + calculation for the active mode.
  const { validationError, output } = useMemo((): {
    validationError: string | null;
    output?: CalcOutput;
  } => {
    const error = validateInputs(activeMode, values);
    if (error) return { validationError: error };
    try {
      return { validationError: null, output: activeMode.calculate(values) };
    } catch (e) {
      return {
        validationError:
          e instanceof Error ? e.message : 'Something went wrong with this calculation.',
      };
    }
  }, [activeMode, values]);

  // The structured result object, ready for a future advisory layer.
  const calculationResult: CalculationResult | null =
    output && !output.error
      ? {
          hub,
          modeId: activeMode.id,
          inputs: values,
          output,
          computedAt: new Date().toISOString(),
        }
      : null;
  void calculationResult; // intentionally unused for now (see README roadmap)

  return (
    <div className="space-y-8">
      <ModeSwitcher modes={modes} activeId={activeMode.id} onSelect={selectMode} />

      {activeMode.description ? (
        <p className="text-sm text-slate-500">{activeMode.description}</p>
      ) : null}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <section className="lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Inputs
          </h2>
          <CalculatorForm mode={activeMode} values={values} onChange={handleFieldChange} />
        </section>

        <section className="space-y-6 lg:col-span-3">
          <div>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Results
            </h2>
            <ResultsPanel mode={activeMode} validationError={validationError} output={output} />
          </div>
          <ScheduleChart mode={activeMode} output={output} />
        </section>
      </div>
    </div>
  );
}
