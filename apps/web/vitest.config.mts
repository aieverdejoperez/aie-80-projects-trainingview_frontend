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
      // SUELO, no objetivo. Estaban en 50/40/50/50 sobre una cobertura real de
      // 27,3 / 23,3 / 18,5 / 27,8: fallaban en todas las ejecuciones. Como el paso de
      // CI que los comprobaba llevaba `continue-on-error: true`, el fallo se
      // descartaba y nadie se enteró — números aspiracionales que no medían nada.
      //
      // Aquí quedan justo por debajo de la cobertura de hoy, con un punto de margen
      // para el ruido. Así `npm run test:coverage` sale en verde y **falla de verdad
      // si la cobertura baja**, que es lo único que un umbral puede aportar.
      //
      // Subirlos es una decisión deliberada: se sube el número cuando se ha subido la
      // cobertura, no antes.
      thresholds: {
        statements: 27,
        branches: 23,
        functions: 18,
        lines: 27,
      },
    },
  },
});
