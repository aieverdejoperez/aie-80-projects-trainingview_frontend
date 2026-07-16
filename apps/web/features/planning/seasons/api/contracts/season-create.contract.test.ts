// Tests de contrato — season-create (POST season/create).
// El body es la identidad de la temporada (SeasonSchema sin id/updated_at/
// active_planning_id); la respuesta es el Season completo creado, con
// active_planning_id de la planificación maestra auto-creada.

import { describe, expect, it } from 'vitest';

import seasonListFx from '../mocks/fixtures/season-list.json';
import { SeasonCreateRequestSchema, SeasonCreateResponseSchema } from './season-create.contract';

// Body de alta derivado del fixture de lista (identidad sin campos de servidor).
function makeCreateBody() {
  const {
    id: _id,
    active_planning_id: _apid,
    periodization_model: _periodizationModel,
    sport_distribution: _sportDistribution,
    summary: _summary,
    ...header
  } = seasonListFx.seasons[0]! as Record<string, unknown>;
  return header;
}

describe('contrato season-create', () => {
  // ─── Test 1 · request válido pasa ──────────────────────────────────────────
  it('SeasonCreateRequestSchema acepta una identidad válida', () => {
    expect(() => SeasonCreateRequestSchema.parse(makeCreateBody())).not.toThrow();
  });

  // ─── Test 1-bis · alta mínima del modal (sin status/objectives) parsea ─────
  it('acepta el body mínimo del modal (defaults de status/objectives)', () => {
    const parsed = SeasonCreateRequestSchema.parse({
      name: 'Temporada test',
      sport: 'running',
      start_date: '2026-01-01',
      end_date: '2026-06-30',
    });
    expect(parsed.status).toBe('borrador');
    expect(parsed.objectives).toEqual([]);
  });

  // ─── Test 2 · strict: clave inesperada lanza ───────────────────────────────
  it('rechaza una clave inesperada en el body (strict heredado del .omit)', () => {
    expect(() => SeasonCreateRequestSchema.parse({ ...makeCreateBody(), __extra: 1 })).toThrow();
  });

  // ─── Test 3 · request inválido lanza ───────────────────────────────────────
  it('rechaza un body sin el campo requerido name', () => {
    const { name: _name, ...bodySinName } = makeCreateBody();
    expect(() => SeasonCreateRequestSchema.parse(bodySinName)).toThrow();
  });

  it('rechaza un body con start_date en formato no YYYY-MM-DD', () => {
    expect(() =>
      SeasonCreateRequestSchema.parse({
        ...makeCreateBody(),
        start_date: '01/01/2026',
      }),
    ).toThrow();
  });

  // ─── Test 5 · response: el Season creado parsea (respuesta del mock) ───────
  it('SeasonCreateResponseSchema acepta el Season creado (fixture de lista)', () => {
    expect(() => SeasonCreateResponseSchema.parse(seasonListFx.seasons[0])).not.toThrow();
  });
});
