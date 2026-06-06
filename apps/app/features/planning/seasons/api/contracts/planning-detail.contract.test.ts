// Tests de contrato — planning-detail (GET/PATCH planning/:id).
// Sin red, sin MSW, sin providers: importamos el schema y el fixture y validamos
// la frontera de datos directamente. El fixture planning-detail.json ES la spec
// ejecutable (FRONTEND-FIRST, TV-699): debe parsear contra PlanningSchema strict.

import { describe, expect, it } from 'vitest';

import planningDetailFx from '../mocks/fixtures/planning-detail.json';
import {
  PlanningDetailResponseSchema,
  PlanningUpdateRequestSchema,
} from './planning-detail.contract';

describe('contrato planning-detail', () => {
  // ─── Test 1 · golden: el fixture parsea contra el response schema ──────────
  it('el fixture planning-detail parsea contra PlanningDetailResponseSchema', () => {
    expect(() => PlanningDetailResponseSchema.parse(planningDetailFx)).not.toThrow();
  });

  // ─── Test 2 · strict: una clave inesperada hace fallar el parse ────────────
  it('rechaza una clave inesperada en el planning (strict muerde)', () => {
    const valid = PlanningDetailResponseSchema.parse(planningDetailFx);
    expect(() => PlanningDetailResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  // ─── Test 3 · request: PATCH body válido pasa, inválido lanza ──────────────
  it('PlanningUpdateRequestSchema acepta un body válido (sin id/updated_at)', () => {
    // El request es el planning completo sin id ni updated_at (viajan aparte).
    const {
      id: _id,
      updated_at: _updatedAt,
      ...body
    } = PlanningDetailResponseSchema.parse(planningDetailFx);
    expect(() => PlanningUpdateRequestSchema.parse(body)).not.toThrow();
  });

  it('PlanningUpdateRequestSchema rechaza un body con sport inválido', () => {
    const {
      id: _id,
      updated_at: _updatedAt,
      ...body
    } = PlanningDetailResponseSchema.parse(planningDetailFx);
    expect(() => PlanningUpdateRequestSchema.parse({ ...body, sport: 'quidditch' })).toThrow();
  });
});
