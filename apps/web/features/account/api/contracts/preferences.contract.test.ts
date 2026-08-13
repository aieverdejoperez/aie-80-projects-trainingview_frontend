// Test de CONTRATO — account/preferences.contract.ts (tema, unidades, locale, a11y).
//
// FE-first (transport-mock). preferences.json lleva `_mock_id` que el handler quita con
// stripMeta() antes de responder → aquí replicamos stripMeta para validar la shape servida.
//
//  · golden — stripMeta(preferences.json) parsea UserPreferencesSchema.
//  · strict — clave extra lanza.
//  · request — UserPreferencesUpdateSchema (partial) válido/ enum inválido.
// LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import preferencesFixture from '../mocks/fixtures/preferences.json';
import { UserPreferencesSchema, UserPreferencesUpdateSchema } from './preferences.contract';

function stripMeta<T extends Record<string, unknown>>(obj: T): Omit<T, '_mock_id' | '_contract'> {
  const { _mock_id, _contract, ...rest } = obj;
  return rest;
}

const preferencesServed = stripMeta(preferencesFixture);

describe('contrato account/preferences', () => {
  it('golden: stripMeta(preferences.json) parsea UserPreferencesSchema', () => {
    expect(() => UserPreferencesSchema.parse(preferencesServed)).not.toThrow();
  });

  it('strict: una clave extra lanza', () => {
    const valid = UserPreferencesSchema.parse(preferencesServed);
    expect(() => UserPreferencesSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('rechaza un theme fuera del enum de marca', () => {
    const valid = UserPreferencesSchema.parse(preferencesServed);
    expect(() => UserPreferencesSchema.parse({ ...valid, theme: 'dark' })).toThrow();
  });

  describe('UserPreferencesUpdateSchema (request, partial)', () => {
    it('acepta un body parcial', () => {
      expect(() => UserPreferencesUpdateSchema.parse({ units_weight: 'lbs' })).not.toThrow();
    });

    it('acepta un body vacío', () => {
      expect(() => UserPreferencesUpdateSchema.parse({})).not.toThrow();
    });

    it('rechaza un enum inválido aun siendo parcial', () => {
      expect(() => UserPreferencesUpdateSchema.parse({ units_distance: 'leagues' })).toThrow();
    });
  });
});
