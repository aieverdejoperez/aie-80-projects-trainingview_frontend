// Tests de contrato — library (GET planning/library → { items: LibraryItem[] }).
// FRONTEND-FIRST (TV-699): el fixture library.json ES la spec. Sin request Zod
// (LibraryParams es interfaz TS) → solo golden + strict.

import { describe, expect, it } from 'vitest';

import libraryFx from '../mocks/fixtures/library.json';
import { LibraryItemSchema, LibraryResponseSchema } from './library.contract';

describe('contrato library', () => {
  // ─── Test 1 · golden ───────────────────────────────────────────────────────
  it('el fixture library parsea contra LibraryResponseSchema', () => {
    expect(() => LibraryResponseSchema.parse(libraryFx)).not.toThrow();
  });

  // ─── Test 2 · strict: clave inesperada en el wrapper lanza ─────────────────
  it('rechaza una clave inesperada en la respuesta (strict muerde)', () => {
    const valid = LibraryResponseSchema.parse(libraryFx);
    expect(() => LibraryResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  // ─── Test 2-bis · strict: clave inesperada en un item lanza ────────────────
  it('rechaza una clave inesperada en un LibraryItem (strict muerde)', () => {
    const [first] = LibraryResponseSchema.parse(libraryFx).items;
    expect(() => LibraryItemSchema.parse({ ...first, __extra: 1 })).toThrow();
  });

  it('rechaza un LibraryItem con kind fuera del enum', () => {
    const [first] = LibraryResponseSchema.parse(libraryFx).items;
    expect(() => LibraryItemSchema.parse({ ...first, kind: 'macro' })).toThrow();
  });
});
