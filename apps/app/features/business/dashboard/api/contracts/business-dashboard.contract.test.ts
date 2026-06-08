// Test de CONTRATO — business/dashboard (KPIs + tendencia de ingresos).
//
// Respuesta de objeto directo (no envuelta). Verifica que el fixture parsea el
// response schema, que los puntos de tendencia parsean, y que `.strict()` corta
// claves extra. LEAN, sin red/MSW/providers.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/business-dashboard.json';
import { BusinessDashboardSchema, RevenueTrendPointSchema } from './business-dashboard.contract';

describe('contrato business/dashboard', () => {
  it('golden: el fixture parsea BusinessDashboardSchema sin lanzar', () => {
    expect(() => BusinessDashboardSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada punto de tendencia parsea RevenueTrendPointSchema', () => {
    const parsed = BusinessDashboardSchema.parse(fixture);
    for (const point of parsed.revenueTrend) {
      expect(() => RevenueTrendPointSchema.parse(point)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = BusinessDashboardSchema.parse(fixture);
    expect(() => BusinessDashboardSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: un punto de tendencia con mes mal formado lanza', () => {
    expect(() => RevenueTrendPointSchema.parse({ month: '2026-1', amountCents: 1000 })).toThrow();
  });
});
