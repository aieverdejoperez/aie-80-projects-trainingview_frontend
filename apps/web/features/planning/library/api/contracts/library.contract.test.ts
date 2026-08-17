// Tests de contrato — library (GET planning/library → { items: LibraryItem[] }).
// FRONTEND-FIRST (TV-699): el fixture library.json ES la spec. Sin request Zod
// (LibraryParams es interfaz TS) → solo golden + strict.

import { describe, expect, it } from 'vitest';

import sessionsFx from '../mocks/fixtures/library-sessions.json';
import libraryFx from '../mocks/fixtures/library.json';
import {
  LibraryItemSchema,
  LibraryResponseSchema,
  LibrarySessionsResponseSchema,
  LibraryWorkNodeSchema,
} from './library.contract';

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

// ─── Árbol de trabajo (Figma 19520:16 / 19524:5) ────────────────────────────
describe('contrato library · árbol de bloques de una actividad', () => {
  it('el fixture de sesiones parsea, con bloques anidados incluidos', () => {
    expect(() => LibrarySessionsResponseSchema.parse(sessionsFx)).not.toThrow();
  });

  it('acepta un bloque que contiene otro bloque (la recursión no se corta al primer nivel)', () => {
    const nested = {
      id: 'b1',
      type: 'block',
      repeat: 2,
      rest: "d./3'",
      children: [
        {
          id: 'b1-b1',
          type: 'block',
          repeat: 2,
          children: [{ id: 'b1-b1-s1', type: 'set', amount: '4×100m', variants: [] }],
        },
      ],
    };
    expect(() => LibraryWorkNodeSchema.parse(nested)).not.toThrow();
  });

  it('acepta subzonas (Z2A) y rechaza un código de zona inventado', () => {
    const set = (zone: string) => ({
      id: 's1',
      type: 'set',
      amount: '100m',
      zone,
      variants: [],
    });
    expect(() => LibraryWorkNodeSchema.parse(set('Z2A'))).not.toThrow();
    expect(() => LibraryWorkNodeSchema.parse(set('Z9'))).toThrow();
  });

  it('strict muerde también dentro del árbol: una clave inesperada en un set lanza', () => {
    const set = {
      id: 's1',
      type: 'set',
      amount: '100m',
      variants: [],
      __extra: 1,
    };
    expect(() => LibraryWorkNodeSchema.parse(set)).toThrow();
  });
});
