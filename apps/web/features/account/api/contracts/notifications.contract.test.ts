// Test de CONTRATO — account/notifications.contract.ts (preferencias por categoría × canal).
//
// FE-first (transport-mock). notifications.json lleva `_mock_id` que el handler quita con
// stripMeta() antes de responder → aquí replicamos stripMeta para validar la shape servida.
//
//  · golden — stripMeta(notifications.json) parsea NotifPreferencesSchema; cada canal OK.
//  · strict — clave extra lanza.
//  · request — NotifPreferencesUpdateSchema (partial) válido.
// LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import notificationsFixture from '../mocks/fixtures/notifications.json';
import {
  NotifChannelSchema,
  NotifPreferencesSchema,
  NotifPreferencesUpdateSchema,
} from './notifications.contract';

function stripMeta<T extends Record<string, unknown>>(obj: T): Omit<T, '_mock_id' | '_contract'> {
  const { _mock_id, _contract, ...rest } = obj;
  return rest;
}

const notifServed = stripMeta(notificationsFixture);

describe('contrato account/notifications', () => {
  it('golden: stripMeta(notifications.json) parsea NotifPreferencesSchema', () => {
    expect(() => NotifPreferencesSchema.parse(notifServed)).not.toThrow();
  });

  it('golden: cada categoría es un NotifChannel válido', () => {
    const parsed = NotifPreferencesSchema.parse(notifServed);
    for (const channel of Object.values(parsed)) {
      expect(() => NotifChannelSchema.parse(channel)).not.toThrow();
    }
  });

  it('strict: una clave extra en las preferencias lanza', () => {
    const valid = NotifPreferencesSchema.parse(notifServed);
    expect(() => NotifPreferencesSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un canal lanza', () => {
    const channel = NotifPreferencesSchema.parse(notifServed).workout_reminders;
    expect(() => NotifChannelSchema.parse({ ...channel, __extra: 1 })).toThrow();
  });

  describe('NotifPreferencesUpdateSchema (request, partial)', () => {
    it('acepta un body parcial (una sola categoría)', () => {
      expect(() =>
        NotifPreferencesUpdateSchema.parse({
          marketing: { push: true, email: false, sms: false },
        }),
      ).not.toThrow();
    });

    it('acepta un body vacío', () => {
      expect(() => NotifPreferencesUpdateSchema.parse({})).not.toThrow();
    });

    it('rechaza un canal con un valor no booleano', () => {
      expect(() =>
        NotifPreferencesUpdateSchema.parse({
          marketing: { push: 'yes', email: false, sms: false },
        }),
      ).toThrow();
    });
  });
});
