// Test de CONTRATO — account/profile-extras.contract.ts (FE-first, TV-705).
//
// Campos de perfil que el backend aún no expone; el mock ES la spec. Verifica:
//  · golden — profile-extras.json (sin claves meta) parsea ProfileExtrasSchema.
//  · golden — defaultProfileExtras (fallback de loading) también parsea.
//  · strict — una clave extra lanza (`.strict()`).
// LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import profileExtrasFixture from '../mocks/fixtures/profile-extras.json';
import { ProfileExtrasSchema, defaultProfileExtras } from './profile-extras.contract';

describe('contrato account/profile-extras', () => {
  it('golden: profile-extras.json parsea ProfileExtrasSchema sin lanzar', () => {
    expect(() => ProfileExtrasSchema.parse(profileExtrasFixture)).not.toThrow();
  });

  it('golden: defaultProfileExtras (fallback) parsea ProfileExtrasSchema', () => {
    expect(() => ProfileExtrasSchema.parse(defaultProfileExtras)).not.toThrow();
  });

  it('strict: una clave extra lanza', () => {
    const valid = ProfileExtrasSchema.parse(profileExtrasFixture);
    expect(() => ProfileExtrasSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });
});
