// Tests de contrato — siku/save-session.contract.ts
//
// Verifican que el contrato Zod y su fixture MSW siguen alineados (la fixture ES la
// spec ejecutable del backend FE-first: el backend NO expone /api/sessions/save).
// La fixture save-session.json es la RESPUESTA ({ ok, session_id }). El request schema
// es el SessionDraftSchema (draft completo). Sin red/MSW/providers: golden + strict +
// request válido/inválido. Casing snake_case. Drift fixture↔schema = FINDING.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/save-session.json';
import { SaveSessionRequestSchema, SaveSessionResponseSchema } from './save-session.contract';

describe('siku · save-session.contract', () => {
  describe('SaveSessionResponseSchema (golden)', () => {
    it('parsea la fixture save-session.json sin lanzar', () => {
      expect(() => SaveSessionResponseSchema.parse(fixture)).not.toThrow();
    });

    it('devuelve ok=true y un session_id no vacío', () => {
      const parsed = SaveSessionResponseSchema.parse(fixture);
      expect(parsed.ok).toBe(true);
      expect(parsed.session_id.length).toBeGreaterThan(0);
    });
  });

  describe('strict', () => {
    it('rechaza una clave extra en la respuesta (`.strict()`)', () => {
      const valid = SaveSessionResponseSchema.parse(fixture);
      expect(() => SaveSessionResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });

    it('rechaza ok=false (la respuesta exige el literal true)', () => {
      expect(() => SaveSessionResponseSchema.parse({ ok: false, session_id: 'ses_1' })).toThrow();
    });
  });

  describe('SaveSessionRequestSchema (request · SessionDraftSchema)', () => {
    const validDraft = {
      id: 'drf-1',
      athlete_id: 'ath-1',
      season_id: 'sea-1',
      date: '2026-06-06',
      time: '08:30',
      sport_id: 'swimming',
      blocks: [],
    };

    it('acepta un draft mínimo válido', () => {
      expect(() => SaveSessionRequestSchema.parse(validDraft)).not.toThrow();
    });

    it('rechaza una fecha mal formada (no YYYY-MM-DD)', () => {
      expect(() => SaveSessionRequestSchema.parse({ ...validDraft, date: '2026-6-6' })).toThrow();
    });

    it('rechaza una hora mal formada (no HH:MM)', () => {
      expect(() => SaveSessionRequestSchema.parse({ ...validDraft, time: '8:30' })).toThrow();
    });

    it('rechaza una clave extra en el draft (`.strict()`)', () => {
      expect(() => SaveSessionRequestSchema.parse({ ...validDraft, __extra: 1 })).toThrow();
    });
  });
});
