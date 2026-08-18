// Test de CONTRATO — social-training/gamification (resumen de progreso · solo lectura).
//
// Respuesta de objeto directo (no envuelta). Verifica que el fixture parsea el
// response schema, que cada insignia parsea, y que `.strict()` corta claves extra.
// LEAN, sin red/MSW/providers.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/gamification.json';
import {
  GamificationBadgeSchema,
  GamificationSummaryResponseSchema,
} from './gamification.contract';

describe('contrato social-training/gamification', () => {
  it('golden: el fixture parsea GamificationSummaryResponseSchema sin lanzar', () => {
    expect(() => GamificationSummaryResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada insignia del fixture parsea GamificationBadgeSchema', () => {
    const parsed = GamificationSummaryResponseSchema.parse(fixture);
    for (const badge of parsed.badges) {
      expect(() => GamificationBadgeSchema.parse(badge)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = GamificationSummaryResponseSchema.parse(fixture);
    expect(() => GamificationSummaryResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en una insignia lanza', () => {
    const badge = GamificationSummaryResponseSchema.parse(fixture).badges[0];
    expect(() => GamificationBadgeSchema.parse({ ...badge, __extra: 1 })).toThrow();
  });
});
