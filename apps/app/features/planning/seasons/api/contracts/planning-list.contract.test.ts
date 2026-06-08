// Tests de contrato — planning-list (GET planning/list → { plannings: [...] }).
// El response es { plannings: PlanningSummary[] } (subset .pick del PlanningSchema).
// No hay fixture propio de la lista: construimos una respuesta mínima válida
// derivada del fixture de detalle (la card es un subset del planning completo).

import { describe, expect, it } from 'vitest';

import planningDetailFx from '../mocks/fixtures/planning-detail.json';
import { PlanningListResponseSchema } from './planning-list.contract';

// Resumen-card derivado del fixture de detalle: id/name/sport/start_date/end_date.
function makeListResponse() {
  const { id, name, sport, start_date, end_date } = planningDetailFx;
  return { plannings: [{ id, name, sport, start_date, end_date }] };
}

describe('contrato planning-list', () => {
  // ─── Test 1 · golden: respuesta mínima válida parsea ───────────────────────
  it('una respuesta { plannings: [...] } válida parsea', () => {
    expect(() => PlanningListResponseSchema.parse(makeListResponse())).not.toThrow();
  });

  // ─── Test 2 · strict: clave inesperada en el wrapper lanza ─────────────────
  it('rechaza una clave inesperada en el objeto respuesta (strict muerde)', () => {
    const valid = makeListResponse();
    expect(() => PlanningListResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  // ─── Test 2-bis · strict: clave inesperada en una card lanza ───────────────
  it('rechaza una clave inesperada dentro de una card (strict heredado del .pick)', () => {
    const valid = makeListResponse();
    const tampered = {
      plannings: [{ ...valid.plannings[0], extraField: true }],
    };
    expect(() => PlanningListResponseSchema.parse(tampered)).toThrow();
  });

  // ─── Test 3 · campo requerido ausente lanza ────────────────────────────────
  it('rechaza una card sin el campo requerido name', () => {
    const valid = makeListResponse();
    const { name: _name, ...cardSinName } = valid.plannings[0]!;
    expect(() => PlanningListResponseSchema.parse({ plannings: [cardSinName] })).toThrow();
  });
});
