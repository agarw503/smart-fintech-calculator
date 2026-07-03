'use client';

import type {
  CashFlowRow,
  FieldConfig,
  Inputs,
  ModeConfig,
} from '@/lib/modeConfig/types';

interface CalculatorFormProps {
  mode: ModeConfig;
  values: Inputs;
  onChange: (key: string, value: Inputs[string]) => void;
}

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-slate-700';

/**
 * Generic, config-driven input form. Renders scalar fields plus the two
 * repeatable list editors (dated cash flows, numeric series). Never bespoke
 * per mode — it reads entirely from `mode.fields`.
 */
export function CalculatorForm({ mode, values, onChange }: CalculatorFormProps) {
  return (
    <form
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      onSubmit={(e) => e.preventDefault()}
    >
      {mode.fields.map((field) => (
        <div
          key={field.key}
          className={
            field.type === 'cashflowList' || field.type === 'numberList'
              ? 'sm:col-span-2'
              : ''
          }
        >
          <Field field={field} value={values[field.key]} onChange={onChange} />
        </div>
      ))}
    </form>
  );
}

function Field({
  field,
  value,
  onChange,
}: {
  field: FieldConfig;
  value: Inputs[string];
  onChange: (key: string, value: Inputs[string]) => void;
}) {
  const label = (
    <label
      htmlFor={field.key}
      className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300"
    >
      {field.label}
      {field.suffix ? (
        <span className="ml-1 font-normal text-slate-400">({field.suffix})</span>
      ) : null}
    </label>
  );

  const helper = field.helperText ? (
    <p className="mt-1 text-xs text-slate-400">{field.helperText}</p>
  ) : null;

  if (field.type === 'cashflowList') {
    return (
      <fieldset>
        {label}
        <CashFlowEditor
          rows={Array.isArray(value) ? (value as CashFlowRow[]) : []}
          onChange={(rows) => onChange(field.key, rows)}
        />
        {helper}
      </fieldset>
    );
  }

  if (field.type === 'numberList') {
    return (
      <fieldset>
        {label}
        <NumberListEditor
          rows={Array.isArray(value) ? (value as number[]) : []}
          onChange={(rows) => onChange(field.key, rows)}
        />
        {helper}
      </fieldset>
    );
  }

  // Scalar numeric field. A cleared input is stored as NaN so validation can
  // flag it, but NaN must not reach the controlled <input value> — show ''.
  const scalar = typeof value === 'number' && Number.isFinite(value) ? value : '';
  return (
    <div>
      {label}
      <div className="relative">
        {field.type === 'currency' ? (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">
            ₹
          </span>
        ) : null}
        <input
          id={field.key}
          type="number"
          inputMode="decimal"
          step={field.step ?? 'any'}
          value={scalar}
          onChange={(e) =>
            onChange(
              field.key,
              e.target.value === '' ? Number.NaN : Number(e.target.value),
            )
          }
          className={
            field.type === 'currency' ? `${inputClass} pl-7` : inputClass
          }
        />
      </div>
      {helper}
    </div>
  );
}

function CashFlowEditor({
  rows,
  onChange,
}: {
  rows: CashFlowRow[];
  onChange: (rows: CashFlowRow[]) => void;
}) {
  const update = (i: number, patch: Partial<CashFlowRow>) =>
    onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            type="date"
            value={row.date}
            onChange={(e) => update(i, { date: e.target.value })}
            className={inputClass}
          />
          <input
            type="number"
            inputMode="decimal"
            value={Number.isFinite(row.amount) ? row.amount : ''}
            onChange={(e) =>
              update(i, {
                amount: e.target.value === '' ? Number.NaN : Number(e.target.value),
              })
            }
            className={inputClass}
            placeholder="Amount"
          />
          <RemoveButton onClick={() => onChange(rows.filter((_, idx) => idx !== i))} />
        </div>
      ))}
      <AddButton
        label="Add cash flow"
        onClick={() =>
          onChange([
            ...rows,
            { date: new Date().toISOString().slice(0, 10), amount: 0 },
          ])
        }
      />
    </div>
  );
}

function NumberListEditor({
  rows,
  onChange,
}: {
  rows: number[];
  onChange: (rows: number[]) => void;
}) {
  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-12 text-xs text-slate-400">#{i + 1}</span>
          <input
            type="number"
            inputMode="decimal"
            value={Number.isFinite(row) ? row : ''}
            onChange={(e) =>
              onChange(
                rows.map((r, idx) =>
                  idx === i
                    ? e.target.value === ''
                      ? Number.NaN
                      : Number(e.target.value)
                    : r,
                ),
              )
            }
            className={inputClass}
          />
          <RemoveButton onClick={() => onChange(rows.filter((_, idx) => idx !== i))} />
        </div>
      ))}
      <AddButton label="Add value" onClick={() => onChange([...rows, 0])} />
    </div>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-dashed border-slate-300 px-3 py-1.5 text-sm text-slate-500 hover:border-slate-400 hover:text-slate-700 dark:border-slate-700 dark:text-slate-400"
    >
      + {label}
    </button>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Remove row"
      className="shrink-0 rounded-lg px-2 py-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
    >
      ✕
    </button>
  );
}
