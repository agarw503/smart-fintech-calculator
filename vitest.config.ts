import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // Resolve the "@/*" alias from tsconfig natively (no extra plugin needed).
    tsconfigPaths: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globals: true,
  },
});
