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

  // El DTO real trae id/code/name/isActive (+ colorHex cuando el backend lo publique):
  // si apareciera cualquier OTRO campo, strict lo caza aquí antes de llegar a pantalla.
  it('rechaza un deporte con la forma de una disciplina (sportId de más)', () => {
    const valid = SportSchema.parse(sportsFx[0]);
    expect(() =>
      SportSchema.parse({
        ...valid,
        sportId: 'a1b2c3d4-0001-4e5f-8a6b-7c8d9e0f1a2b',
      }),
    ).toThrow();
  });

  // ─── colorHex · el color es dato de catálogo ───────────────────────────────
  // El backend lo sirve como `string?` en `#RRGGBB` mayúsculas (verificado campo a
  // campo contra tv-be-color el 2026-07-28). El contrato tiene que tragar las tres
  // formas sin romperse: ausente, nulo y con hex — beta puede ir por detrás del
  // backend, y si `colorHex` fuese requerido un despliegue desacompasado dejaría de
  // parsear el catálogo entero por un dato que es solo de presentación.
  it('acepta un deporte SIN colorHex y lo normaliza a null (beta puede ir por detrás)', () => {
    const { colorHex: _omitido, ...sinColor } = SportSchema.parse(sportsFx[0]);
    expect(SportSchema.parse(sinColor).colorHex).toBeNull();
  });

  it('acepta colorHex nulo y colorHex con hex', () => {
    const valid = SportSchema.parse(sportsFx[0]);
    expect(SportSchema.parse({ ...valid, colorHex: null }).colorHex).toBeNull();
    expect(SportSchema.parse({ ...valid, colorHex: '#1D62B8' }).colorHex).toBe('#1D62B8');
  });

  it('el fixture trae el color del catálogo, incluido un deporte sin color', () => {
    const parsed = SportsResponseSchema.parse(sportsFx);
    const swimming = parsed.find((sport) => sport.code === 'swimming');
    expect(swimming?.colorHex).toMatch(/^#[0-9A-F]{6}$/);
    // Canoa va sin color a propósito: es el caso "el catálogo no da color" vivo en
    // los mocks, para que la presentación neutra se ejercite de verdad.
    expect(parsed.find((sport) => sport.code === 'canoe')?.colorHex).toBeNull();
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
