// Tests de contrato — user-profile/update-profile.contract.ts
//
// PUT /users/me/profile devuelve void → no hay response schema que validar; el
// contrato útil es el REQUEST (UpdateProfileRequestSchema, alineado 1:1 con el record
// C# UpdateProfileRequest, snake_case, `time_zone` requerido). Validamos: body válido
// pasa, faltar `time_zone` lanza, casing erróneo (`timezone`) lanza por `.strict()`,
// y campos opcionales (phone/avatar_url) admiten null/ausencia.

import { describe, expect, it } from 'vitest';

import { UpdateProfileRequestSchema } from './update-profile.contract';

const validBody = {
  first_name: 'Martí',
  last_name: 'Verdejo',
  birthdate: '1990-05-14',
  time_zone: 'Europe/Madrid',
};

describe('user-profile · update-profile.contract', () => {
  describe('UpdateProfileRequestSchema (request)', () => {
    it('acepta un body válido mínimo (campos requeridos)', () => {
      expect(() => UpdateProfileRequestSchema.parse(validBody)).not.toThrow();
    });

    it('acepta phone/avatar_url opcionales en null', () => {
      expect(() =>
        UpdateProfileRequestSchema.parse({
          ...validBody,
          phone: null,
          avatar_url: null,
        }),
      ).not.toThrow();
    });

    it('rechaza si falta `time_zone` (requerido)', () => {
      const { time_zone: _omit, ...withoutTimeZone } = validBody;
      expect(() => UpdateProfileRequestSchema.parse(withoutTimeZone)).toThrow();
    });

    it('rechaza el alias legacy `timezone` (casing único snake_case, `.strict()`)', () => {
      const { time_zone: _omit, ...rest } = validBody;
      expect(() =>
        UpdateProfileRequestSchema.parse({
          ...rest,
          timezone: 'Europe/Madrid',
        }),
      ).toThrow();
    });

    it('rechaza birthdate con formato inválido', () => {
      expect(() =>
        UpdateProfileRequestSchema.parse({
          ...validBody,
          birthdate: '14/05/1990',
        }),
      ).toThrow();
    });

    it('rechaza un campo inesperado (`.strict()`)', () => {
      expect(() => UpdateProfileRequestSchema.parse({ ...validBody, __extra: 1 })).toThrow();
    });
  });
});
