// Tests de contrato — planning-create (POST planning/create).
// Solo hay request schema (la respuesta reutiliza el de detalle). El body es la
// cabecera del planning (PlanningSchema sin id/updated_at/macrocycles).
// Derivamos un body válido del fixture de detalle.

import { describe, expect, it } from 'vitest';

import planningDetailFx from '../mocks/fixtures/planning-detail.json';
import { PlanningCreateRequestSchema } from './planning-create.contract';

// Cabecera de creación: planning sin id/updated_at/macrocycles.
function makeCreateBody() {
  const {
    id: _id,
    updated_at: _updatedAt,
    macrocycles: _macrocycles,
    ...header
  } = planningDetailFx;
  return header;
}

describe('contrato planning-create', () => {
  // ─── Test 1 · request válido pasa ──────────────────────────────────────────
  it('PlanningCreateRequestSchema acepta una cabecera válida', () => {
    expect(() => PlanningCreateRequestSchema.parse(makeCreateBody())).not.toThrow();
  });

  // ─── Test 2 · strict: clave inesperada lanza ───────────────────────────────
  it('rechaza una clave inesperada en el body (strict heredado del .omit)', () => {
    expect(() => PlanningCreateRequestSchema.parse({ ...makeCreateBody(), __extra: 1 })).toThrow();
  });

  // ─── Test 3 · request inválido lanza ───────────────────────────────────────
  it('rechaza un body sin el campo requerido name', () => {
    const { name: _name, ...bodySinName } = makeCreateBody();
    expect(() => PlanningCreateRequestSchema.parse(bodySinName)).toThrow();
  });

  it('rechaza un body con start_date en formato no YYYY-MM-DD', () => {
    expect(() =>
      PlanningCreateRequestSchema.parse({ ...makeCreateBody(), start_date: '01/01/2026' }),
    ).toThrow();
  });
});
