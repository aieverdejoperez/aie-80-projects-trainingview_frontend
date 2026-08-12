// Tests de contrato — season-list (GET season/list → { seasons: [...] }).
// El response es { seasons: SeasonListItem[] } (subset .pick del SeasonSchema).
// El fixture season-list.json (5 temporadas, 2 activas, como el diseño Figma
// 16059-8602; objetivos A/B/C por temporada) ES la spec ejecutable.

import { describe, expect, it } from 'vitest';

import seasonListFx from '../mocks/fixtures/season-list.json';
import { SeasonListResponseSchema } from './season-list.contract';

// Card mínima: solo los campos requeridos del Season (los demás tienen default
// u opcional).
function makeListResponse() {
  const { id, name, sport_id, start_date, end_date } = seasonListFx.seasons[0]!;
  return { seasons: [{ id, name, sport_id, start_date, end_date }] };
}

describe('contrato season-list', () => {
  // ─── Test 0 · golden: el fixture de 5 temporadas parsea contra el schema ───
  it('el fixture season-list (5 temporadas con campos del diseño) parsea', () => {
    expect(() => SeasonListResponseSchema.parse(seasonListFx)).not.toThrow();
  });

  // ─── Test 0-bis · 5 temporadas, 2 activas (coherencia con el diseño) ───────
  it('contiene 5 temporadas, 2 de ellas con status "activa"', () => {
    const parsed = SeasonListResponseSchema.parse(seasonListFx);
    expect(parsed.seasons).toHaveLength(5);
    expect(parsed.seasons.filter((s) => s.status === 'activa')).toHaveLength(2);
  });

  // ─── Test 0-ter · objetivos A/B/C: sample-1 tiene su carrera A ─────────────
  it('la temporada sample-1 tiene un objetivo de prioridad A con fecha', () => {
    const parsed = SeasonListResponseSchema.parse(seasonListFx);
    const s1 = parsed.seasons.find((s) => s.id === 'sample-1');
    const objetivoA = s1?.objectives.find((o) => o.priority === 'A');
    expect(objetivoA?.name).toBe('Ironman 70.3 Barcelona');
    expect(objetivoA?.date).toBe('2026-09-27');
  });

  // ─── Test 1 · golden: respuesta mínima (solo campos requeridos) parsea ─────
  it('una respuesta { seasons: [...] } mínima (campos base) parsea', () => {
    expect(() => SeasonListResponseSchema.parse(makeListResponse())).not.toThrow();
  });

  // ─── Test 1-bis · card con campos opcionales del diseño parsea ─────────────
  it('una card con status/athlete/periodization/summary opcionales parsea', () => {
    const card = {
      ...makeListResponse().seasons[0],
      status: 'borrador',
      athlete_name: 'Test Atleta',
      periodization_model: '3:1',
      summary: { duration_weeks: 10 },
      active_planning_id: 'plan-x',
    };
    expect(() => SeasonListResponseSchema.parse({ seasons: [card] })).not.toThrow();
  });

  // ─── Test 2 · tolerante: clave inesperada en el wrapper se ignora ──────────
  // Wrapper .passthrough() a propósito (decisión ef7c5fe): el backend puede
  // añadir paginación (total, page…) sin romper el parse.
  it('tolera una clave inesperada en el objeto respuesta (passthrough)', () => {
    const valid = makeListResponse();
    const parsed = SeasonListResponseSchema.parse({ ...valid, __extra: 1 });
    expect(parsed.seasons).toHaveLength(1);
  });

  // ─── Test 2-bis · tolerante: clave inesperada en una card se descarta ──────
  // El pick de card usa .strip(): el backend puede devolver el Season completo
  // y solo nos quedamos con los campos del pick, sin fallar.
  it('descarta (sin lanzar) una clave inesperada dentro de una card (strip)', () => {
    const valid = makeListResponse();
    const tampered = {
      seasons: [{ ...valid.seasons[0], extraField: true }],
    };
    const parsed = SeasonListResponseSchema.parse(tampered);
    expect(parsed.seasons[0]).not.toHaveProperty('extraField');
  });

  // ─── Test 3 · campo requerido ausente lanza ────────────────────────────────
  it('rechaza una card sin el campo requerido name', () => {
    const valid = makeListResponse();
    const { name: _name, ...cardSinName } = valid.seasons[0]!;
    expect(() => SeasonListResponseSchema.parse({ seasons: [cardSinName] })).toThrow();
  });
});
