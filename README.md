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

**Phase 1 (engine) and Phase 2 (hub pages + UI) are both complete.** The
calculation engine has 47 passing unit tests, and all three hubs render their
modes through a single config-driven form/results/chart pipeline.

## Getting started

```bash
npm install
npm test        # run the engine test suite (Vitest)
npm run dev     # start the dev server → http://localhost:3000
npm run build   # production build
```

Visit `/loans`, `/investments`, or `/returns`. Each hub reads its active mode
from a `?mode=` query param (e.g. `/loans?mode=apr`).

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
    engines/          # calculation engine + tests
    modeConfig/       # per-hub mode configs (types, loan/investment/returns, registry)
    validation.ts     # plain-code input validation
    format.ts         # currency / percent display helpers
  components/         # ModeSwitcher, CalculatorForm, ResultsPanel, ScheduleChart, HubClient
  app/
    loans/            # /loans hub
    investments/      # /investments hub
    returns/          # /returns hub
```

## UI architecture

Each hub page is a thin **server** component that reads `?mode=` and hands the
hub key to `HubClient`, a **client** component that loads that hub's config
array from the registry and drives everything: the `ModeSwitcher` (mirrors the
active mode to the URL), the config-driven `CalculatorForm` (scalar fields plus
repeatable cash-flow / series editors), live validation, the `ResultsPanel`
(generic result cards, or an inline message on validation failure / solver
non-convergence), and the `ScheduleChart` (Recharts, keyed off `chartType`).
Adding a mode is a config entry — no new components.

The full `CalculationResult` (inputs + structured output) is held in page state,
shaped for the future advisory layer described below.

## Roadmap

- **AI advisory layer (future).** A conversational advisor that explains and
  contextualizes results, **grounded in the calculator's own structured JSON
  output** (inputs + outputs + any schedule/cash-flow arrays) so its guidance is
  always tied to a real calculation rather than free-form generation. The
  calculation-result object produced on each hub page is intentionally kept
  well-structured to make this integration straightforward. *No code for this
  layer exists yet — it is a planned addition only.*
