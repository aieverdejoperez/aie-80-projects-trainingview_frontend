// Test de CONTRATO — account/privacy.contract.ts (privacidad + data-export + delete).
//
// FE-first (transport-mock). privacy.json lleva clave meta `_mock_id` que el handler
// quita con stripMeta() antes de responder → aquí replicamos stripMeta para validar la
// shape servida. data-export / delete no tienen fixture → objeto válido mínimo en test.
//
//  · golden — stripMeta(privacy.json) parsea PrivacySettingsSchema; strict.
//  · request — PrivacySettingsUpdateSchema (partial) válido; DeleteAccountRequestSchema
//              válido/ inválido (confirmation literal 'ELIMINAR', `.strict()`).
//  · response — DataExportRequestSchema + DeleteAccountResponseSchema (objeto mínimo).
// LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import privacyFixture from '../mocks/fixtures/privacy.json';
import {
  DataExportRequestSchema,
  DeleteAccountRequestSchema,
  DeleteAccountResponseSchema,
  PrivacySettingsSchema,
  PrivacySettingsUpdateSchema,
} from './privacy.contract';

function stripMeta<T extends Record<string, unknown>>(obj: T): Omit<T, '_mock_id' | '_contract'> {
  const { _mock_id, _contract, ...rest } = obj;
  return rest;
}

const privacyServed = stripMeta(privacyFixture);

describe('contrato account/privacy', () => {
  describe('PrivacySettingsSchema (golden, sin meta)', () => {
    it('golden: stripMeta(privacy.json) parsea PrivacySettingsSchema', () => {
      expect(() => PrivacySettingsSchema.parse(privacyServed)).not.toThrow();
    });

    it('strict: una clave extra lanza', () => {
      const valid = PrivacySettingsSchema.parse(privacyServed);
      expect(() => PrivacySettingsSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });

    it('rechaza un enum fuera de rango (profile_visibility)', () => {
      const valid = PrivacySettingsSchema.parse(privacyServed);
      expect(() =>
        PrivacySettingsSchema.parse({ ...valid, profile_visibility: 'secret' }),
      ).toThrow();
    });
  });

  describe('PrivacySettingsUpdateSchema (request, partial)', () => {
    it('acepta un body parcial', () => {
      expect(() =>
        PrivacySettingsUpdateSchema.parse({ profile_visibility: 'private' }),
      ).not.toThrow();
    });

    it('acepta un body vacío (todo opcional)', () => {
      expect(() => PrivacySettingsUpdateSchema.parse({})).not.toThrow();
    });

    it('rechaza un valor de enum inválido aun siendo parcial', () => {
      expect(() => PrivacySettingsUpdateSchema.parse({ allow_dm_from: 'anyone' })).toThrow();
    });
  });

  describe('DataExportRequestSchema (sin fixture → objeto mínimo)', () => {
    it('acepta el estado idle con todos los campos en null', () => {
      expect(() =>
        DataExportRequestSchema.parse({
          status: 'idle',
          requested_at: null,
          ready_at: null,
          expires_at: null,
          download_url: null,
        }),
      ).not.toThrow();
    });

    it('strict: una clave extra lanza', () => {
      expect(() =>
        DataExportRequestSchema.parse({
          status: 'idle',
          requested_at: null,
          ready_at: null,
          expires_at: null,
          download_url: null,
          __extra: 1,
        }),
      ).toThrow();
    });
  });

  describe('DeleteAccountRequestSchema (request)', () => {
    it('acepta password + confirmation literal ELIMINAR', () => {
      expect(() =>
        DeleteAccountRequestSchema.parse({
          current_password: 'pass',
          confirmation: 'ELIMINAR',
        }),
      ).not.toThrow();
    });

    it('rechaza una confirmation distinta del literal', () => {
      expect(() =>
        DeleteAccountRequestSchema.parse({
          current_password: 'pass',
          confirmation: 'BORRAR',
        }),
      ).toThrow();
    });

    it('strict: una clave extra lanza', () => {
      expect(() =>
        DeleteAccountRequestSchema.parse({
          current_password: 'pass',
          confirmation: 'ELIMINAR',
          __extra: 1,
        }),
      ).toThrow();
    });
  });

  describe('DeleteAccountResponseSchema (sin fixture → objeto mínimo)', () => {
    it('acepta { ok: true, effective_at }', () => {
      expect(() =>
        DeleteAccountResponseSchema.parse({
          ok: true,
          effective_at: new Date().toISOString(),
        }),
      ).not.toThrow();
    });
  });
});
