// Tests de contrato — monitoring/test-protocols.contract.ts
//
// Verifican que el contrato Zod y su fixture MSW siguen alineados (la fixture SON la
// spec ejecutable del backend FE-first: el backend NO expone monitoring/test/protocols).
// La respuesta es `{ protocols: TestProtocol[] }`. Sin red/MSW/providers: golden +
// strict. Casing camelCase (durationMin). Drift fixture↔schema = FINDING.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/test-protocols.json';
import { TestProtocolSchema, TestProtocolsResponseSchema } from './test-protocols.contract';

describe('monitoring · test-protocols.contract', () => {
  describe('TestProtocolsResponseSchema (golden)', () => {
    it('parsea la fixture test-protocols.json sin lanzar', () => {
      expect(() => TestProtocolsResponseSchema.parse(fixture)).not.toThrow();
    });

    it('cada protocolo de la fixture parsea TestProtocolSchema', () => {
      const parsed = TestProtocolsResponseSchema.parse(fixture);
      expect(parsed.protocols.length).toBeGreaterThan(0);
      for (const protocol of parsed.protocols) {
        expect(() => TestProtocolSchema.parse(protocol)).not.toThrow();
      }
    });
  });

  describe('strict', () => {
    it('rechaza una clave extra en la respuesta (`.strict()`)', () => {
      const valid = TestProtocolsResponseSchema.parse(fixture);
      expect(() => TestProtocolsResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });

    it('rechaza una clave extra dentro de un protocolo (`.strict()`)', () => {
      const valid = TestProtocolsResponseSchema.parse(fixture);
      const [first, ...rest] = valid.protocols;
      expect(() =>
        TestProtocolsResponseSchema.parse({
          protocols: [{ ...first, __extra: 1 }, ...rest],
        }),
      ).toThrow();
    });
  });
});
