// Test de CONTRATO — account/security.contract.ts (cambio de contraseña + 2FA).
//
// change-password es REAL-BE; 2FA es FE-first (transport-mock). Ninguno tiene fixture
// JSON → los response schemas se validan construyendo el objeto válido mínimo en el
// propio test (igual que MarkThreadRead en messaging). Los request schemas se validan
// válido/ inválido, incluyendo los `.refine()` (mismatch + must_be_different) y el
// blindaje `.strict()`. LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import {
  ChangePasswordRequestSchema,
  ChangePasswordResponseSchema,
  TwoFaDisableRequestSchema,
  TwoFaDisableResponseSchema,
  TwoFaEnrollStartResponseSchema,
  TwoFaEnrollVerifyRequestSchema,
  TwoFaEnrollVerifyResponseSchema,
  TwoFaStatusResponseSchema,
} from './security.contract';

describe('contrato account/security', () => {
  describe('ChangePasswordResponseSchema (sin fixture → objeto mínimo)', () => {
    it('acepta { ok: true, sessionsInvalidated }', () => {
      expect(() =>
        ChangePasswordResponseSchema.parse({
          ok: true,
          sessionsInvalidated: 2,
        }),
      ).not.toThrow();
    });

    it('strict: una clave extra lanza', () => {
      expect(() =>
        ChangePasswordResponseSchema.parse({
          ok: true,
          sessionsInvalidated: 0,
          __extra: 1,
        }),
      ).toThrow();
    });

    it('rechaza sessionsInvalidated negativo', () => {
      expect(() =>
        ChangePasswordResponseSchema.parse({
          ok: true,
          sessionsInvalidated: -1,
        }),
      ).toThrow();
    });
  });

  describe('ChangePasswordRequestSchema (request, con refines)', () => {
    const valid = {
      current_password: 'viejaPass1',
      new_password: 'nuevaPass1',
      new_password_confirm: 'nuevaPass1',
    };

    it('acepta un body válido', () => {
      expect(() => ChangePasswordRequestSchema.parse(valid)).not.toThrow();
    });

    it('rechaza si new_password y su confirmación no coinciden', () => {
      expect(() =>
        ChangePasswordRequestSchema.parse({
          ...valid,
          new_password_confirm: 'otraCosa1',
        }),
      ).toThrow();
    });

    it('rechaza si la nueva contraseña es igual a la actual', () => {
      expect(() =>
        ChangePasswordRequestSchema.parse({
          current_password: 'mismaPass1',
          new_password: 'mismaPass1',
          new_password_confirm: 'mismaPass1',
        }),
      ).toThrow();
    });

    it('rechaza new_password demasiado corta (< 8)', () => {
      expect(() =>
        ChangePasswordRequestSchema.parse({
          current_password: 'viejaPass1',
          new_password: 'corta',
          new_password_confirm: 'corta',
        }),
      ).toThrow();
    });

    it('strict: una clave extra lanza', () => {
      expect(() => ChangePasswordRequestSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });
  });

  describe('2FA status (real/mock, objeto minimo)', () => {
    it('TwoFaStatusResponseSchema acepta un estado enabled valido', () => {
      expect(() =>
        TwoFaStatusResponseSchema.parse({
          status: 'enabled',
          isEnabled: true,
          enabledAt: '2026-07-03T05:00:00.000Z',
          enrollmentExpiresAt: null,
        }),
      ).not.toThrow();
    });

    it('TwoFaStatusResponseSchema rechaza claves extra', () => {
      expect(() =>
        TwoFaStatusResponseSchema.parse({
          status: 'disabled',
          isEnabled: false,
          enabledAt: null,
          enrollmentExpiresAt: null,
          __extra: 1,
        }),
      ).toThrow();
    });
  });

  describe('2FA enroll start / verify (FE-first, objeto mínimo)', () => {
    it('TwoFaEnrollStartResponseSchema acepta un objeto válido', () => {
      expect(() =>
        TwoFaEnrollStartResponseSchema.parse({
          enrollment_id: 'enroll_abc',
          qr_code_data_url: 'data:image/png;base64,AAAA',
          secret: 'JBSWY3DPEHPK3PXP',
          uri: 'otpauth://totp/TrainingView:marti?secret=JBSWY3DPEHPK3PXP',
        }),
      ).not.toThrow();
    });

    it('TwoFaEnrollStartResponseSchema rechaza una uri que no es otpauth://', () => {
      expect(() =>
        TwoFaEnrollStartResponseSchema.parse({
          enrollment_id: 'enroll_abc',
          qr_code_data_url: 'data:image/png;base64,AAAA',
          secret: 'JBSWY3DPEHPK3PXP',
          uri: 'https://example.com/totp',
        }),
      ).toThrow();
    });

    it('TwoFaEnrollVerifyRequestSchema acepta un code de 6 dígitos', () => {
      expect(() =>
        TwoFaEnrollVerifyRequestSchema.parse({
          enrollment_id: 'enroll_abc',
          code: '123456',
        }),
      ).not.toThrow();
    });

    it('TwoFaEnrollVerifyRequestSchema rechaza un code que no es 6 dígitos', () => {
      expect(() =>
        TwoFaEnrollVerifyRequestSchema.parse({
          enrollment_id: 'enroll_abc',
          code: '12ab',
        }),
      ).toThrow();
    });

    it('TwoFaEnrollVerifyResponseSchema acepta 10 recovery codes de 10 chars', () => {
      const recovery_codes = Array.from({ length: 10 }, () => 'ABCDEFGHIJ');
      expect(() =>
        TwoFaEnrollVerifyResponseSchema.parse({
          enrolled: true,
          recovery_codes,
        }),
      ).not.toThrow();
    });

    it('TwoFaEnrollVerifyResponseSchema rechaza si hay menos de 10 recovery codes', () => {
      const recovery_codes = Array.from({ length: 9 }, () => 'ABCDEFGHIJ');
      expect(() =>
        TwoFaEnrollVerifyResponseSchema.parse({
          enrolled: true,
          recovery_codes,
        }),
      ).toThrow();
    });
  });

  describe('2FA disable (FE-first, objeto mínimo)', () => {
    it('TwoFaDisableRequestSchema acepta password + totp de 6 dígitos', () => {
      expect(() =>
        TwoFaDisableRequestSchema.parse({
          current_password: 'pass',
          totp_code: '123456',
        }),
      ).not.toThrow();
    });

    it('TwoFaDisableRequestSchema rechaza un totp_code inválido', () => {
      expect(() =>
        TwoFaDisableRequestSchema.parse({
          current_password: 'pass',
          totp_code: 'abcdef',
        }),
      ).toThrow();
    });

    it('TwoFaDisableResponseSchema acepta { ok: true } y rechaza clave extra', () => {
      expect(() => TwoFaDisableResponseSchema.parse({ ok: true })).not.toThrow();
      expect(() => TwoFaDisableResponseSchema.parse({ ok: true, __extra: 1 })).toThrow();
    });
  });
});
