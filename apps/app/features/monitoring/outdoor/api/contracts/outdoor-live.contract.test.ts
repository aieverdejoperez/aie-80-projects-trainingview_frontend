// Tests de contrato — monitoring/outdoor-live.contract.ts
//
// Verifican que el contrato Zod y su fixture MSW siguen alineados (la fixture SON la
// spec ejecutable del backend FE-first: el backend NO expone monitoring/outdoor/live).
// La respuesta es `{ live: OutdoorLive | null }`; la fixture trae una sesión activa
// (live != null). Sin red/MSW/providers: golden + strict + el caso null. Casing
// camelCase (paceMinKm, distanceM…). Drift fixture↔schema = FINDING.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/outdoor-live.json';
import { OutdoorLiveResponseSchema } from './outdoor-live.contract';

describe('monitoring · outdoor-live.contract', () => {
  describe('OutdoorLiveResponseSchema (golden)', () => {
    it('parsea la fixture outdoor-live.json (sesión activa) sin lanzar', () => {
      expect(() => OutdoorLiveResponseSchema.parse(fixture)).not.toThrow();
    });

    it('la fixture trae una sesión en vivo (live no es null)', () => {
      const parsed = OutdoorLiveResponseSchema.parse(fixture);
      expect(parsed.live).not.toBeNull();
    });
  });

  describe('nullable', () => {
    it('acepta { live: null } (sin sesión activa)', () => {
      expect(() => OutdoorLiveResponseSchema.parse({ live: null })).not.toThrow();
    });
  });

  describe('strict', () => {
    it('rechaza una clave extra en la respuesta (`.strict()`)', () => {
      const valid = OutdoorLiveResponseSchema.parse(fixture);
      expect(() => OutdoorLiveResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });

    it('rechaza una clave extra dentro de metrics (`.strict()`)', () => {
      const valid = OutdoorLiveResponseSchema.parse(fixture);
      if (valid.live === null) throw new Error('fixture debería traer sesión activa');
      const mutated = {
        live: { ...valid.live, metrics: { ...valid.live.metrics, __extra: 1 } },
      };
      expect(() => OutdoorLiveResponseSchema.parse(mutated)).toThrow();
    });
  });
});
