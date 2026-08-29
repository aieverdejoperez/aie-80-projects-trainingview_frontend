// Tests de contrato — messaging/threads.contract.ts
//
// Verifican que el contrato Zod y su fixture MSW siguen alineados (la fixture ES la
// spec ejecutable del backend FE-first). Sin red, sin MSW, sin providers: solo
// parsean el fixture contra el schema y comprueban el blindaje `.strict()` + el
// request schema. Una fixture que deje de parsear = drift contrato↔mock (FINDING).

import { describe, expect, it } from 'vitest';

import threadsFixture from '../mocks/fixtures/threads.json';
import { ThreadsResponseSchema } from './threads.contract';

describe('messaging · threads.contract', () => {
  describe('ThreadsResponseSchema (golden)', () => {
    it('parsea la fixture threads.json (array directo de hilos) sin lanzar', () => {
      expect(() => ThreadsResponseSchema.parse(threadsFixture)).not.toThrow();
    });

    it('devuelve un array con el mismo número de hilos que la fixture', () => {
      const parsed = ThreadsResponseSchema.parse(threadsFixture);
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed).toHaveLength(threadsFixture.length);
    });
  });

  describe('strict', () => {
    it('rechaza un campo inesperado en un hilo (`.strict()`)', () => {
      const [first] = threadsFixture;
      const withExtra = [{ ...first, __extra: 1 }];
      expect(() => ThreadsResponseSchema.parse(withExtra)).toThrow();
    });
  });
});
