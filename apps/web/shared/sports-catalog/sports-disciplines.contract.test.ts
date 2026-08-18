// Tests de contrato — sports-catalog/disciplines.
// El fixture ES el espejo ejecutable del endpoint real (verificado 1:1 contra
// SportsCatalogDisciplinesEndpoints.cs el 2026-07-28): golden (parsea) + strict
// (clave de más muerde) + invariantes de la spec §IN + coherencia con el catálogo
// de deportes (todo `sportId` apunta a un deporte que existe).

import { describe, expect, it } from 'vitest';

import sportsDisciplinesFx from './fixtures/sports-disciplines.json';
import sportsFx from './fixtures/sports.json';
import {
  SportDisciplineSchema,
  SportsDisciplinesResponseSchema,
} from './sports-disciplines.contract';

describe('contrato sports-catalog · disciplines (GET sports-catalog/disciplines)', () => {
  // ─── Test 1 · golden ───────────────────────────────────────────────────────
  it('el fixture sports-disciplines parsea contra SportsDisciplinesResponseSchema', () => {
    expect(() => SportsDisciplinesResponseSchema.parse(sportsDisciplinesFx)).not.toThrow();
  });

  // ─── Test 2 · strict ───────────────────────────────────────────────────────
  it('rechaza una clave inesperada en una disciplina (strict muerde)', () => {
    const valid = SportDisciplineSchema.parse(sportsDisciplinesFx[0]);
    expect(() => SportDisciplineSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  // ─── Test 3 · invariantes de la spec ───────────────────────────────────────
  it('cada disciplina trae id uuid, code y name no vacíos e isActive', () => {
    const parsed = SportsDisciplinesResponseSchema.parse(sportsDisciplinesFx);
    expect(parsed.length).toBeGreaterThanOrEqual(8);
    for (const discipline of parsed) {
      expect(discipline.code.length).toBeGreaterThan(0);
      expect(discipline.name.length).toBeGreaterThan(0);
      expect(discipline.isActive).toBe(true);
    }
  });

  it('rechaza un id que no es uuid (los GUID del catálogo real son la referencia)', () => {
    expect(() =>
      SportDisciplineSchema.parse({
        ...sportsDisciplinesFx[0],
        id: 'discipline-1',
      }),
    ).toThrow();
  });

  // ─── Test 4 · coherencia con el catálogo de deportes ───────────────────────
  // Los dos fixtures son el mismo catálogo visto a dos niveles: una disciplina
  // huérfana (sportId que no existe) haría que una pantalla que agrupe por deporte
  // perdiera modalidades sin avisar.
  it('todo sportId de una disciplina existe en el catálogo de deportes', () => {
    const parsed = SportsDisciplinesResponseSchema.parse(sportsDisciplinesFx);
    const sportIds = new Set(sportsFx.map((sport) => sport.id));
    for (const discipline of parsed) {
      expect(sportIds.has(discipline.sportId)).toBe(true);
    }
  });

  it('los 8 deportes canónicos tienen al menos una modalidad', () => {
    const parsed = SportsDisciplinesResponseSchema.parse(sportsDisciplinesFx);
    const covered = new Set(parsed.map((discipline) => discipline.sportId));
    expect(covered.size).toBe(8);
  });

  it('no queda senderismo en el catálogo (fuera de la lista canónica)', () => {
    const codes = sportsDisciplinesFx.map((discipline) => discipline.code);
    expect(codes).not.toContain('hiking');
  });
});
