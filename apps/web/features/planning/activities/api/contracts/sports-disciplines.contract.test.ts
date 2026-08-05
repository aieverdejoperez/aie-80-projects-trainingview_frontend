// Tests de contrato — sports-catalog/disciplines (R12 alta-actividad).
// El fixture ES el espejo ejecutable mientras el backend implementa el endpoint:
// golden (parsea) + strict (clave de más muerde) + invariantes de la spec §IN.

import { describe, expect, it } from 'vitest';

import sportsDisciplinesFx from '../mocks/fixtures/sports-disciplines.json';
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
    expect(parsed.length).toBe(8);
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
});
