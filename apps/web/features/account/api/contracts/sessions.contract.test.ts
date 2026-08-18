// Test de CONTRATO — account/sessions.contract.ts (sesiones activas + eventos seguridad).
//
// Los fixtures llevan claves meta `_mock_id` / `_contract` para trazabilidad; el handler
// MSW las quita con stripMeta() ANTES de responder (los schemas son `.strict()`). Aquí
// replicamos ese stripMeta para validar la shape REALMENTE servida contra el schema.
// Esto NO es un finding: el contrato documenta el contrato sin meta y el handler lo cumple.
//
//  · golden — stripMeta(sessions.json) parsea SessionsListResponseSchema; cada sesión OK.
//  · golden — stripMeta(security-events.json) parsea SecurityEventsListResponseSchema.
//  · strict — clave extra lanza.
// revoke / revoke-others usan schemas privados (no exportados) → no se importan aquí.
// LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import securityEventsFixture from '../mocks/fixtures/security-events.json';
import sessionsFixture from '../mocks/fixtures/sessions.json';
import {
  SecurityEventSchema,
  SecurityEventsListResponseSchema,
  SessionSchema,
  SessionsListResponseSchema,
} from './sessions.contract';

// Mismo stripMeta que el handler MSW: quita las claves de trazabilidad del fixture.
function stripMeta<T extends Record<string, unknown>>(obj: T): Omit<T, '_mock_id' | '_contract'> {
  const { _mock_id, _contract, ...rest } = obj;
  return rest;
}

const sessionsServed = stripMeta(sessionsFixture);
const securityEventsServed = stripMeta(securityEventsFixture);

describe('contrato account/sessions', () => {
  describe('SessionsListResponseSchema (golden, sin meta)', () => {
    it('golden: stripMeta(sessions.json) parsea SessionsListResponseSchema', () => {
      expect(() => SessionsListResponseSchema.parse(sessionsServed)).not.toThrow();
    });

    it('golden: cada sesión parsea SessionSchema', () => {
      const parsed = SessionsListResponseSchema.parse(sessionsServed);
      expect(parsed.sessions.length).toBeGreaterThan(0);
      for (const session of parsed.sessions) {
        expect(() => SessionSchema.parse(session)).not.toThrow();
      }
    });

    it('strict: una clave extra en la respuesta lanza', () => {
      const valid = SessionsListResponseSchema.parse(sessionsServed);
      expect(() => SessionsListResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
    });

    it('strict: una clave extra en una sesión lanza', () => {
      const session = SessionsListResponseSchema.parse(sessionsServed).sessions[0];
      expect(() => SessionSchema.parse({ ...session, __extra: 1 })).toThrow();
    });
  });

  describe('SecurityEventsListResponseSchema (golden, sin meta)', () => {
    it('golden: stripMeta(security-events.json) parsea SecurityEventsListResponseSchema', () => {
      expect(() => SecurityEventsListResponseSchema.parse(securityEventsServed)).not.toThrow();
    });

    it('golden: cada evento parsea SecurityEventSchema', () => {
      const parsed = SecurityEventsListResponseSchema.parse(securityEventsServed);
      expect(parsed.events.length).toBeGreaterThan(0);
      for (const event of parsed.events) {
        expect(() => SecurityEventSchema.parse(event)).not.toThrow();
      }
    });

    it('strict: una clave extra en un evento lanza', () => {
      const event = SecurityEventsListResponseSchema.parse(securityEventsServed).events[0];
      expect(() => SecurityEventSchema.parse({ ...event, __extra: 1 })).toThrow();
    });
  });
});
