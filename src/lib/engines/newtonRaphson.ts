/**
 * Shared numerical root-finder used by the loan, TVM, and returns engines.
 *
 * Newton-Raphson iterates x_{k+1} = x_k - f(x_k) / f'(x_k). When no analytic
 * derivative is supplied we approximate it with a small central perturbation.
 * We deliberately never throw on failure to converge — callers (APR, XIRR, …)
 * decide how to surface a non-solution to the user.
 */

export interface NewtonRaphsonOptions {
  /** Analytic derivative f'(x). If omitted, a numerical derivative is used. */
  derivative?: (x: number) => number;
  /** Starting guess for the root. Default 0.1. */
  initialGuess?: number;
  /** Absolute convergence tolerance on |f(x)|. Default 1e-6. */
  tolerance?: number;
  /** Maximum iterations before giving up. Default 100. */
  maxIterations?: number;
  /** Step size for the numerical derivative. Default 1e-6. */
  epsilon?: number;
}

export interface NewtonRaphsonResult {
  /** The root found (or the best estimate reached when not converged). */
  rate: number;
  /** True when |f(rate)| fell within tolerance before maxIterations. */
  converged: boolean;
  /** Number of iterations performed. */
  iterations: number;
}

/**
 * Find a root of `f` via Newton-Raphson.
 *
 * @param f          The function whose root we want, f(x) = 0.
 * @param options    Optional derivative, initial guess, tolerance, limits.
 */
export function newtonRaphson(
  f: (x: number) => number,
  options: NewtonRaphsonOptions = {},
): NewtonRaphsonResult {
  const {
    derivative,
    initialGuess = 0.1,
    tolerance = 1e-6,
    maxIterations = 100,
    epsilon = 1e-6,
  } = options;

  const fprime =
    derivative ??
    ((x: number): number => (f(x + epsilon) - f(x - epsilon)) / (2 * epsilon));

  let x = initialGuess;

  for (let iterations = 1; iterations <= maxIterations; iterations++) {
    const fx = f(x);

    // Already close enough — accept the current estimate.
    if (Math.abs(fx) < tolerance) {
      return { rate: x, converged: true, iterations: iterations - 1 };
    }

    const dfx = fprime(x);

    // Flat/undefined slope: Newton step is undefined, bail out gracefully.
    if (!Number.isFinite(dfx) || dfx === 0) {
      return { rate: x, converged: false, iterations };
    }

    const next = x - fx / dfx;

    // Diverged to a non-finite value: report failure rather than NaN garbage.
    if (!Number.isFinite(next)) {
      return { rate: x, converged: false, iterations };
    }

    // Converged on the step size.
    if (Math.abs(next - x) < tolerance) {
      return { rate: next, converged: true, iterations };
    }

    x = next;
  }

  return { rate: x, converged: false, iterations: maxIterations };
}
