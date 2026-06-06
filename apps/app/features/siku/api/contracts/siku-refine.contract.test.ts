// Tests de contrato — siku/siku-refine.contract.ts
//
// Verifican que el contrato Zod y su fixture MSW siguen alineados (la fixture ES la
// spec ejecutable del backend FE-first: el backend NO expone /api/siku/refine).
// La respuesta de refine reutiliza el shape de generate + `warning` opcional, que la
// fixture sí incluye. Sin red/MSW/providers: golden + strict + request válido/inválido.
// Casing snake_case (draft_id, current_blocks…). Drift fixture↔schema = FINDING.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/siku-refine.json';
import { SikuRefineRequestSchema, SikuRefineResponseSchema } from './siku-refine.contract';

describe('siku · siku-refine.contract', () => {
  describe('SikuRefineResponseSchema (golden)', () => {
    it('parsea la fixture siku-refine.json sin lanzar', () => {
      expect(() => SikuRefineResponseSchema.parse(fixture)).not.toThrow();
    });

    it('conserva el campo opcional `warning` de la fixture', () => {
      const parsed = SikuRefineResponseSchema.parse(fixture);
      expect(parsed.warning).toBeDefined();
    });
  });

  describe('strict', () => {
    it('rechaza una clave extra en la respuesta (`.strict()`)', () => {
      const valid = SikuRefineResponseSchema.parse(fixture);
      expect(() => SikuRefineResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });
  });

  describe('SikuRefineRequestSchema (request)', () => {
    const validRequest = {
      draft_id: 'drf-1',
      prompt: 'Baja el volumen total a 2000m y sube la intensidad del último bloque',
      current_blocks: [],
    };

    it('acepta una request mínima válida', () => {
      expect(() => SikuRefineRequestSchema.parse(validRequest)).not.toThrow();
    });

    it('rechaza un draft_id vacío (min 1)', () => {
      expect(() => SikuRefineRequestSchema.parse({ ...validRequest, draft_id: '' })).toThrow();
    });

    it('rechaza una clave extra en la request (`.strict()`)', () => {
      expect(() => SikuRefineRequestSchema.parse({ ...validRequest, __extra: 1 })).toThrow();
    });
  });
});
