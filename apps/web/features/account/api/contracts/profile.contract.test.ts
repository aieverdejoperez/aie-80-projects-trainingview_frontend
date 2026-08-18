// Test de CONTRATO — account/profile.contract.ts.
//
// Verifica alineación contrato Zod ↔ fixture MSW (spec ejecutable):
//  · golden  — user-profile.json parsea UserProfileViewSchema (= verdad del backend,
//              camelCase, sin claves meta) sin lanzar; cada sport parsea su sub-schema.
//  · strict  — una clave extra lanza (`.strict()`).
//  · request — UserProfileUpdateSchema (el shape FE que manda el form) válido/ inválido.
// `composeUserProfile` NO es un schema (es un compositor) → no se testea como parse.
// LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import userProfileFixture from '../mocks/fixtures/user-profile.json';
import {
  UserProfileUpdateSchema,
  UserProfileViewSchema,
  UserSportProfileViewSchema,
} from './profile.contract';

describe('contrato account/profile', () => {
  describe('UserProfileViewSchema (golden = backend UserProfileView)', () => {
    it('golden: user-profile.json parsea UserProfileViewSchema sin lanzar', () => {
      expect(() => UserProfileViewSchema.parse(userProfileFixture)).not.toThrow();
    });

    it('golden: cada sport del fixture parsea UserSportProfileViewSchema', () => {
      const parsed = UserProfileViewSchema.parse(userProfileFixture);
      expect(parsed.sports.length).toBeGreaterThan(0);
      for (const sport of parsed.sports) {
        expect(() => UserSportProfileViewSchema.parse(sport)).not.toThrow();
      }
    });

    it('strict: una clave extra en el perfil lanza', () => {
      const valid = UserProfileViewSchema.parse(userProfileFixture);
      expect(() => UserProfileViewSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });

    it('strict: una clave extra en un sport lanza', () => {
      const sport = UserProfileViewSchema.parse(userProfileFixture).sports[0];
      expect(() => UserSportProfileViewSchema.parse({ ...sport, __extra: 1 })).toThrow();
    });
  });

  describe('UserProfileUpdateSchema (request)', () => {
    it('acepta un body válido (handle + bio + city)', () => {
      expect(() =>
        UserProfileUpdateSchema.parse({
          handle: 'marti-verdejo',
          bio: 'Atleta amateur',
          city: 'Palma',
        }),
      ).not.toThrow();
    });

    it('acepta un body vacío (todos los campos opcionales)', () => {
      expect(() => UserProfileUpdateSchema.parse({})).not.toThrow();
    });

    it('rechaza un handle con formato inválido (mayúsculas / espacios)', () => {
      expect(() => UserProfileUpdateSchema.parse({ handle: 'Martí Verdejo' })).toThrow();
    });

    it('rechaza un country que no es de 2 letras', () => {
      expect(() => UserProfileUpdateSchema.parse({ country: 'ESP' })).toThrow();
    });

    it('acepta country en null (nullable)', () => {
      expect(() => UserProfileUpdateSchema.parse({ country: null })).not.toThrow();
    });
  });
});
