# Smart Fintech Calculator

A fintech calculator web app with three hub pages — **Loans**, **Investments**,
and **Returns** — each offering multiple calculation modes through a mode
switcher, backed by a shared, fully-tested calculation engine.

This is a portfolio project: code quality, test coverage, and a clean commit
history are treated as first-class concerns.

## Tech stack

- **Next.js** (App Router) + **React** + **TypeScript**
- **Tailwind CSS** for styling
- **Recharts** for charts
- **Vitest** for unit tests on the calculation engine
- Deploy target: **Vercel**

## Status

**Phase 1 (calculation engine) is complete** — all engines are implemented and
unit-tested (47 tests passing). Phase 2 (hub pages and UI) is not yet built.

## Getting started

```bash
npm install
npm test        # run the engine test suite (Vitest)
npm run dev     # start the Next.js dev server (UI is Phase 2)
```

## Calculation engine

All financial math lives in `src/lib/engines/`, framework-free and independently
testable:

| Module | Responsibilities |
| --- | --- |
| `newtonRaphson.ts` | Generic Newton-Raphson root finder (numeric-derivative fallback). Returns `{ rate, converged, iterations }`; never throws on non-convergence. |
| `loanEngine.ts` | EMI, amortization schedule, mortgage payment, down-payment math (forward + reverse LTV), effective APR (solved via Newton-Raphson). |
| `tvmEngine.ts` | SIP future value (closed-form + step-up loop), FD maturity, compound/simple interest, and a general `solveTVM` master solver. |
| `returnsEngine.ts` | XIRR (dated irregular flows), IRR (evenly spaced), ROI, average return (arithmetic mean vs CAGR). |

Each module has a co-located `*.test.ts` verifying results against known
references, checking internal consistency (e.g. amortization principal sums to
the loan amount, `solveTVM` round-trips PV↔FV), and confirming pathological
inputs return `converged: false` rather than crashing.

Run the suite:

```bash
npm test
```

## Project structure

```
src/
  lib/
    engines/          # calculation engine + tests (Phase 1 — done)
    modeConfig/       # per-hub field configs (Phase 2)
  components/         # ModeSwitcher, CalculatorForm, ResultsPanel, ScheduleChart (Phase 2)
  app/
    loans/            # /loans hub (Phase 2)
    investments/      # /investments hub (Phase 2)
    returns/          # /returns hub (Phase 2)
```

## Roadmap

- **Phase 2 — Hub pages & UI.** Config-driven `CalculatorForm` / `ResultsPanel`
  rendered generically from per-hub mode configs, a query-param mode switcher,
  Recharts visualizations, and a plain-code validation layer.
- **AI advisory layer (future).** A conversational advisor that explains and
  contextualizes results, **grounded in the calculator's own structured JSON
  output** (inputs + outputs + any schedule/cash-flow arrays) so its guidance is
  always tied to a real calculation rather than free-form generation. The
  calculation-result object produced on each hub page is intentionally kept
  well-structured to make this integration straightforward. *No code for this
  layer exists yet — it is a planned addition only.*
