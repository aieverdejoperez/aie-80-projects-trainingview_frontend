// Tests de contrato — planning-list (GET season/list → { plannings: [...] }).
// El response es { plannings: PlanningSummary[] } (subset .pick del PlanningSchema).
// El fixture planning-list.json (5 temporadas, 2 activas, como el diseño Figma
// 16059-8602) ES la spec ejecutable y debe parsear contra el schema ampliado.

import { describe, expect, it } from 'vitest';

import planningDetailFx from '../mocks/fixtures/planning-detail.json';
import planningListFx from '../mocks/fixtures/planning-list.json';
import { PlanningListResponseSchema } from './planning-list.contract';

// Resumen-card derivado del fixture de detalle: id/name/sport/start_date/end_date.
function makeListResponse() {
  const { id, name, sport, start_date, end_date } = planningDetailFx;
  return { plannings: [{ id, name, sport, start_date, end_date }] };
}

describe('contrato planning-list', () => {
  // ─── Test 0 · golden: el fixture de 5 temporadas parsea contra el schema ───
  it('el fixture planning-list (5 temporadas con campos del diseño) parsea', () => {
    expect(() => PlanningListResponseSchema.parse(planningListFx)).not.toThrow();
  });

  // ─── Test 0-bis · 5 temporadas, 2 activas (coherencia con el diseño) ───────
  it('contiene 5 temporadas, 2 de ellas con status "activa"', () => {
    const parsed = PlanningListResponseSchema.parse(planningListFx);
    expect(parsed.plannings).toHaveLength(5);
    expect(parsed.plannings.filter((p) => p.status === 'activa')).toHaveLength(2);
  });

  // ─── Test 1 · golden: respuesta mínima (solo campos base) sigue parseando ──
  it('una respuesta { plannings: [...] } mínima (campos base) parsea', () => {
    expect(() => PlanningListResponseSchema.parse(makeListResponse())).not.toThrow();
  });

  // ─── Test 1-bis · aditivo: una card con los campos nuevos opcionales parsea ─
  it('una card con status/athlete/periodization/summary opcionales parsea', () => {
    const card = {
      ...makeListResponse().plannings[0],
      status: 'borrador',
      athlete_name: 'Test Atleta',
      periodization_model: '3:1',
      summary: { duration_weeks: 10 },
    };
    expect(() => PlanningListResponseSchema.parse({ plannings: [card] })).not.toThrow();
  });

  // ─── Test 2 · tolerante: clave inesperada en el wrapper se ignora ──────────
  // Desde ef7c5fe (2026-06-29) el wrapper es .passthrough() a propósito: el
  // backend puede añadir campos de paginación (total, page…) sin romper el
  // parse. Antes era .strict() y lanzaba — este test comprobaba ESE
  // comportamiento viejo; se actualiza para reflejar la decisión deliberada.
  it('tolera una clave inesperada en el objeto respuesta (passthrough)', () => {
    const valid = makeListResponse();
    const parsed = PlanningListResponseSchema.parse({ ...valid, __extra: 1 });
    expect(parsed).toMatchObject(valid);
  });

  // ─── Test 2-bis · tolerante: clave inesperada en una card se descarta ──────
  // Desde ef7c5fe el pick de card usa .strip() a propósito: el backend (Pedro)
  // devuelve el Planning completo (mode, macrocycles, updated_at…) y solo nos
  // quedamos con los campos del pick, sin fallar. Antes heredaba .strict() del
  // PlanningSchema padre y lanzaba — mismo motivo que el test anterior.
  it('descarta (sin lanzar) una clave inesperada dentro de una card (strip heredado del .pick)', () => {
    const valid = makeListResponse();
    const tampered = {
      plannings: [{ ...valid.plannings[0], extraField: true }],
    };
    const parsed = PlanningListResponseSchema.parse(tampered);
    expect(parsed.plannings[0]).not.toHaveProperty('extraField');
    expect(parsed.plannings[0]).toMatchObject(valid.plannings[0]!);
  });

  // ─── Test 3 · campo requerido ausente lanza ────────────────────────────────
  it('rechaza una card sin el campo requerido name', () => {
    const valid = makeListResponse();
    const { name: _name, ...cardSinName } = valid.plannings[0]!;
    expect(() => PlanningListResponseSchema.parse({ plannings: [cardSinName] })).toThrow();
  });
});
