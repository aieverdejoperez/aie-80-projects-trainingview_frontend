// Tests de contrato — sports-catalog/sports.
// El fixture ES el espejo ejecutable del endpoint real (verificado 1:1 contra
// SportsCatalogSportsEndpoints.cs · AppSportDto el 2026-07-28): golden + strict
// (una clave de más muerde, que es lo que atrapa una deriva del backend) +
// invariantes + la lista canónica de 8 deportes decidida por producto.

import { describe, expect, it } from 'vitest';

import sportsFx from './fixtures/sports.json';
import { SportSchema, SportsResponseSchema } from './sports.contract';

/** Los 8 deportes canónicos. Kayak y canoa SEPARADOS; senderismo NO está. */
const CANONICAL_CODES = [
  'swimming',
  'running',
  'trail',
  'cycling',
  'strength',
  'triathlon',
  'kayak',
  'canoe',
];

describe('contrato sports-catalog · sports (GET sports-catalog/sports)', () => {
  // ─── Test 1 · golden ───────────────────────────────────────────────────────
  it('el fixture sports parsea contra SportsResponseSchema', () => {
    expect(() => SportsResponseSchema.parse(sportsFx)).not.toThrow();
  });

  // ─── Test 2 · strict ───────────────────────────────────────────────────────
  it('rechaza una clave inesperada en un deporte (strict muerde)', () => {
    const valid = SportSchema.parse(sportsFx[0]);
    expect(() => SportSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  // El DTO real trae EXACTAMENTE id/code/name/isActive: si el backend añadiera un
  // campo, strict lo caza aquí antes de que llegue a una pantalla.
  it('rechaza un deporte con la forma de una disciplina (sportId de más)', () => {
    const valid = SportSchema.parse(sportsFx[0]);
    expect(() =>
      SportSchema.parse({ ...valid, sportId: 'a1b2c3d4-0001-4e5f-8a6b-7c8d9e0f1a2b' }),
    ).toThrow();
  });

  // ─── Test 3 · invariantes ──────────────────────────────────────────────────
  it('cada deporte trae id uuid, code y name no vacíos e isActive', () => {
    const parsed = SportsResponseSchema.parse(sportsFx);
    for (const sport of parsed) {
      expect(sport.code.length).toBeGreaterThan(0);
      expect(sport.name.length).toBeGreaterThan(0);
      expect(sport.isActive).toBe(true);
    }
  });

  it('rechaza un id que no es uuid (el catálogo real usa GUID)', () => {
    expect(() => SportSchema.parse({ ...sportsFx[0], id: 'sport-1' })).toThrow();
  });

  it('rechaza un code vacío (es la clave de mapeo del FE)', () => {
    expect(() => SportSchema.parse({ ...sportsFx[0], code: '' })).toThrow();
  });

  // ─── Test 4 · lista canónica ───────────────────────────────────────────────
  it('el fixture trae los 8 deportes canónicos, sin repetidos', () => {
    const parsed = SportsResponseSchema.parse(sportsFx);
    const codes = parsed.map((sport) => sport.code);
    expect(parsed.length).toBe(8);
    expect(new Set(codes).size).toBe(8);
    expect([...codes].sort()).toEqual([...CANONICAL_CODES].sort());
  });

  it('kayak y canoa son deportes separados y no hay senderismo', () => {
    const codes = sportsFx.map((sport) => sport.code);
    expect(codes).toContain('kayak');
    expect(codes).toContain('canoe');
    expect(codes).not.toContain('hiking');
  });

  it('los GUID de deporte son únicos', () => {
    const ids = sportsFx.map((sport) => sport.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
