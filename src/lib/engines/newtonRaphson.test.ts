import { describe, it, expect } from 'vitest';
import { newtonRaphson } from './newtonRaphson';

describe('newtonRaphson', () => {
  it('finds a root of a simple quadratic (x^2 - 2) using a numerical derivative', () => {
    const result = newtonRaphson((x) => x * x - 2, { initialGuess: 1 });
    expect(result.converged).toBe(true);
    expect(result.rate).toBeCloseTo(Math.SQRT2, 6);
  });

  it('uses an analytic derivative when provided', () => {
    const result = newtonRaphson((x) => x * x - 2, {
      derivative: (x) => 2 * x,
      initialGuess: 1,
    });
    expect(result.converged).toBe(true);
    expect(result.rate).toBeCloseTo(Math.SQRT2, 6);
    // Analytic derivative should converge quickly.
    expect(result.iterations).toBeLessThan(10);
  });

  it('finds a cubic root (x^3 - x - 2)', () => {
    const result = newtonRaphson((x) => x ** 3 - x - 2, { initialGuess: 1.5 });
    expect(result.converged).toBe(true);
    // Verify by plugging the root back in. Residual is bounded by the solver
    // tolerance (1e-6), so compare at 5 decimals rather than 6.
    expect(result.rate ** 3 - result.rate - 2).toBeCloseTo(0, 5);
    expect(result.rate).toBeCloseTo(1.5213797, 5);
  });

  it('reports converged:false without throwing on a zero-derivative point', () => {
    // f(x) = x^2 has a minimum at 0 where f'(0) = 0; starting there stalls.
    const result = newtonRaphson((x) => x * x + 1, {
      derivative: () => 0,
      initialGuess: 0,
    });
    expect(result.converged).toBe(false);
    expect(Number.isFinite(result.rate)).toBe(true);
  });

  it('reports converged:false for a function with no real root instead of looping forever', () => {
    // x^2 + 1 = 0 has no real root; Newton oscillates and never converges.
    const result = newtonRaphson((x) => x * x + 1, {
      initialGuess: 1,
      maxIterations: 50,
    });
    expect(result.converged).toBe(false);
    expect(result.iterations).toBe(50);
  });

  it('respects a custom tolerance and honours the default initial guess', () => {
    const result = newtonRaphson((x) => x - 0.25, { tolerance: 1e-10 });
    expect(result.converged).toBe(true);
    expect(result.rate).toBeCloseTo(0.25, 10);
  });
});
