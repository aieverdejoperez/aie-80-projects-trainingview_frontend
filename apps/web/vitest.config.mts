/// <reference types="vitest" />
import { resolve } from 'node:path';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: {
    jsx: 'automatic',
  },
  resolve: {
    alias: {
      '@': resolve(import.meta.dirname, '.'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/shared/setup.ts'],
    globals: false,
    css: true,
    include: [
      'shared/**/*.test.{ts,tsx}',
      'features/**/*.test.{ts,tsx}',
      'tests/unit/**/*.test.{ts,tsx}',
    ],
    exclude: ['tests/e2e/**', 'node_modules/**', '.next/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['shared/**/*.{ts,tsx}', 'features/**/*.{ts,tsx}'],
      exclude: ['**/*.d.ts', '**/index.ts', '**/*.test.{ts,tsx}', '**/tests/**'],
      thresholds: {
        statements: 50,
        branches: 40,
        functions: 50,
        lines: 50,
      },
    },
  },
});
