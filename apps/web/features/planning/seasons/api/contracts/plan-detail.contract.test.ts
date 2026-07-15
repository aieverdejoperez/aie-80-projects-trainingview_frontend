// Tests de contrato — plan-detail (GET/PATCH plan/:planId).
// Sin red, sin MSW, sin providers: importamos el schema y el fixture y validamos
// la frontera de datos directamente. El fixture plan-detail.json ES la spec
// ejecutable (FRONTEND-FIRST): debe parsear contra PlanningSchema strict, con
// el versionado de la doctrina Temporada≠Planificación (season_id/is_active).

import { describe, expect, it } from 'vitest';

import planDetailFx from '../mocks/fixtures/plan-detail.json';
import { PlanDetailResponseSchema, PlanUpdateRequestSchema } from './plan-detail.contract';

describe('contrato plan-detail', () => {
  // ─── Test 1 · golden: el fixture parsea contra el response schema ──────────
  it('el fixture plan-detail parsea contra PlanDetailResponseSchema', () => {
    expect(() => PlanDetailResponseSchema.parse(planDetailFx)).not.toThrow();
  });

  // ─── Test 1-bis · versionado: la maestra de sample-1 está activa ───────────
  // (version_kind ya no existe: el "tipo" de versión no se persiste — TV-706)
  it('el fixture es la planificación ACTIVA de la temporada sample-1', () => {
    const parsed = PlanDetailResponseSchema.parse(planDetailFx);
    expect(parsed.season_id).toBe('sample-1');
    expect(parsed.is_active).toBe(true);
  });

  // ─── Test 2 · strict: una clave inesperada hace fallar el parse ────────────
  it('rechaza una clave inesperada en el plan (strict muerde)', () => {
    const valid = PlanDetailResponseSchema.parse(planDetailFx);
    expect(() => PlanDetailResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  // ─── Test 3 · request: PATCH body válido pasa, inválido lanza ──────────────
  it('PlanUpdateRequestSchema acepta un body válido (sin id/updated_at/season_id)', () => {
    // El request es el plan completo sin id/updated_at (viajan aparte) ni
    // season_id (inmutable: un plan no cambia de temporada).
    const {
      id: _id,
      updated_at: _updatedAt,
      season_id: _seasonId,
      ...body
    } = PlanDetailResponseSchema.parse(planDetailFx);
    expect(() => PlanUpdateRequestSchema.parse(body)).not.toThrow();
  });

  // ─── Test 3-bis · PATCH PARCIAL: un rename manda solo {name} ────────────────
  // Omitir `macrocycles` es válido y significa "conserva el árbol" — el rename
  // de un plan no activo NUNCA debe viajar con macrocycles: [].
  it('PlanUpdateRequestSchema acepta un body parcial (solo name)', () => {
    expect(() => PlanUpdateRequestSchema.parse({ name: 'Plan B renombrado' })).not.toThrow();
  });

  it('PlanUpdateRequestSchema rechaza un body con sport inválido', () => {
    const {
      id: _id,
      updated_at: _updatedAt,
      season_id: _seasonId,
      ...body
    } = PlanDetailResponseSchema.parse(planDetailFx);
    expect(() => PlanUpdateRequestSchema.parse({ ...body, sport: 'quidditch' })).toThrow();
  });
});
