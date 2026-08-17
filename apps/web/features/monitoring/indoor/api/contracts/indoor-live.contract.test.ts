// Tests de contrato — monitoring/indoor-live.contract.ts
//
// Verifican que el contrato Zod y su fixture MSW siguen alineados (la fixture SON la
// spec ejecutable del backend FE-first: el backend NO expone monitoring/indoor/live).
// La respuesta es `{ live: IndoorLive | null }`; la fixture trae una sesión activa
// (live != null). Sin red/MSW/providers: golden + strict + el caso null. Casing
// camelCase (cadenceRpm, distanceM…). Drift fixture↔schema = FINDING.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/indoor-live.json';
import { IndoorLiveResponseSchema } from './indoor-live.contract';

describe('monitoring · indoor-live.contract', () => {
  describe('IndoorLiveResponseSchema (golden)', () => {
    it('parsea la fixture indoor-live.json (sesión activa) sin lanzar', () => {
      expect(() => IndoorLiveResponseSchema.parse(fixture)).not.toThrow();
    });

    it('la fixture trae una sesión en vivo (live no es null)', () => {
      const parsed = IndoorLiveResponseSchema.parse(fixture);
      expect(parsed.live).not.toBeNull();
    });
  });

  describe('nullable', () => {
    it('acepta { live: null } (sin sesión activa)', () => {
      expect(() => IndoorLiveResponseSchema.parse({ live: null })).not.toThrow();
    });
  });

  describe('strict', () => {
    it('rechaza una clave extra en la respuesta (`.strict()`)', () => {
      const valid = IndoorLiveResponseSchema.parse(fixture);
      expect(() => IndoorLiveResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });

    it('rechaza una clave extra dentro de metrics (`.strict()`)', () => {
      const valid = IndoorLiveResponseSchema.parse(fixture);
      if (valid.live === null) throw new Error('fixture debería traer sesión activa');
      const mutated = {
        live: { ...valid.live, metrics: { ...valid.live.metrics, __extra: 1 } },
      };
      expect(() => IndoorLiveResponseSchema.parse(mutated)).toThrow();
    });
  });
});
