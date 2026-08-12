// Tests de contrato — monitoring/streaming-config.contract.ts
//
// Verifican que el contrato Zod y su fixture MSW siguen alineados (la fixture SON la
// spec ejecutable del backend FE-first: el backend NO expone monitoring/streaming/config).
// La respuesta es `{ available, provider?, streamUrl? }` (provider/streamUrl solo cuando
// available=true, como en la fixture). Sin red/MSW/providers: golden + strict. Casing
// camelCase (streamUrl). Drift fixture↔schema = FINDING.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/streaming-config.json';
import { StreamingConfigResponseSchema } from './streaming-config.contract';

describe('monitoring · streaming-config.contract', () => {
  describe('StreamingConfigResponseSchema (golden)', () => {
    it('parsea la fixture streaming-config.json sin lanzar', () => {
      expect(() => StreamingConfigResponseSchema.parse(fixture)).not.toThrow();
    });

    it('la fixture expone streaming disponible con provider y streamUrl', () => {
      const parsed = StreamingConfigResponseSchema.parse(fixture);
      expect(parsed.available).toBe(true);
      expect(parsed.provider).toBeDefined();
      expect(parsed.streamUrl).toBeDefined();
    });
  });

  describe('forma alternativa', () => {
    it('acepta { available: false } sin provider ni streamUrl', () => {
      expect(() => StreamingConfigResponseSchema.parse({ available: false })).not.toThrow();
    });
  });

  describe('strict', () => {
    it('rechaza una clave extra en la respuesta (`.strict()`)', () => {
      const valid = StreamingConfigResponseSchema.parse(fixture);
      expect(() => StreamingConfigResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });

    it('rechaza un streamUrl que no es una URL válida', () => {
      expect(() =>
        StreamingConfigResponseSchema.parse({
          available: true,
          streamUrl: 'not-a-url',
        }),
      ).toThrow();
    });
  });
});
