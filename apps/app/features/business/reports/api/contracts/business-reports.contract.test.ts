// Test de CONTRATO — business/reports (series agregadas para charts).
//
// Respuesta de objeto directo con tres arrays de series. Verifica golden parse +
// parse de cada punto de serie + `.strict()`. LEAN, sin red/MSW/providers.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/business-reports.json';
import {
  BusinessReportsSchema,
  ClientGrowthPointSchema,
  RevenueByMonthPointSchema,
  TopServicePointSchema,
} from './business-reports.contract';

describe('contrato business/reports', () => {
  it('golden: el fixture parsea BusinessReportsSchema sin lanzar', () => {
    expect(() => BusinessReportsSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada punto de cada serie parsea su schema', () => {
    const parsed = BusinessReportsSchema.parse(fixture);
    for (const point of parsed.revenueByMonth) {
      expect(() => RevenueByMonthPointSchema.parse(point)).not.toThrow();
    }
    for (const point of parsed.clientGrowth) {
      expect(() => ClientGrowthPointSchema.parse(point)).not.toThrow();
    }
    for (const point of parsed.topServices) {
      expect(() => TopServicePointSchema.parse(point)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = BusinessReportsSchema.parse(fixture);
    expect(() => BusinessReportsSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: un punto de top-services con clave extra lanza', () => {
    const point = BusinessReportsSchema.parse(fixture).topServices[0];
    expect(() => TopServicePointSchema.parse({ ...point, __extra: 1 })).toThrow();
  });
});
