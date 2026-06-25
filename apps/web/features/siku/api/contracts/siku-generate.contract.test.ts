// Tests de contrato — siku/siku-generate.contract.ts
//
// Verifican que el contrato Zod y su fixture MSW siguen alineados (la fixture ES la
// spec ejecutable del backend FE-first: el backend NO expone /api/siku/generate).
// Sin red, sin MSW, sin providers: parsean el fixture contra el response schema,
// comprueban el blindaje `.strict()`, y validan el request schema (válido/inválido).
// Casing snake_case (athlete_id, total_distance_m…). Una fixture que deje de parsear
// = drift contrato↔mock (FINDING).

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/siku-generate.json';
import { SikuGenerateRequestSchema, SikuGenerateResponseSchema } from './siku-generate.contract';

describe('siku · siku-generate.contract', () => {
  describe('SikuGenerateResponseSchema (golden)', () => {
    it('parsea la fixture siku-generate.json sin lanzar', () => {
      expect(() => SikuGenerateResponseSchema.parse(fixture)).not.toThrow();
    });

    it('cada bloque de la respuesta tiene id, kind y label', () => {
      const parsed = SikuGenerateResponseSchema.parse(fixture);
      expect(parsed.blocks.length).toBeGreaterThan(0);
      for (const block of parsed.blocks) {
        expect(block.id.length).toBeGreaterThan(0);
        expect(block.kind).toBeTruthy();
        expect(block.label.length).toBeGreaterThan(0);
      }
    });
  });

  describe('strict', () => {
    it('rechaza una clave extra en la respuesta (`.strict()`)', () => {
      const valid = SikuGenerateResponseSchema.parse(fixture);
      expect(() => SikuGenerateResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });

    it('rechaza una clave extra dentro de un bloque (`.strict()`)', () => {
      const valid = SikuGenerateResponseSchema.parse(fixture);
      const [firstBlock, ...rest] = valid.blocks;
      const mutated = {
        ...valid,
        blocks: [{ ...firstBlock, __extra: 1 }, ...rest],
      };
      expect(() => SikuGenerateResponseSchema.parse(mutated)).toThrow();
    });
  });

  describe('SikuGenerateRequestSchema (request)', () => {
    const validRequest = {
      athlete_id: 'ath-1',
      sport_id: 'swimming',
      prompt: 'Sesión de natación Z2 de 2400m centrada en técnica',
    };

    it('acepta una request mínima válida', () => {
      expect(() => SikuGenerateRequestSchema.parse(validRequest)).not.toThrow();
    });

    it('rechaza un sport_id fuera del enum', () => {
      expect(() =>
        SikuGenerateRequestSchema.parse({
          ...validRequest,
          sport_id: 'football',
        }),
      ).toThrow();
    });

    it('rechaza un prompt demasiado corto (min 3)', () => {
      expect(() => SikuGenerateRequestSchema.parse({ ...validRequest, prompt: 'ok' })).toThrow();
    });

    it('rechaza una clave extra en la request (`.strict()`)', () => {
      expect(() => SikuGenerateRequestSchema.parse({ ...validRequest, __extra: 1 })).toThrow();
    });
  });
});
