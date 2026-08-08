// Tests de verifyTrainingviewJwt (@tv/siku/auth) — la verificación HS256 del access
// token de AppApi que usa apps/siku-service. Los tokens se fabrican aquí con el mismo
// esquema que backend/src/Apps/AppApi/IdentityAccess/JwtTokenService.cs (HS256,
// iss/aud de appsettings, claim nameidentifier con la URI larga).

import { createHmac } from 'node:crypto';
import { verifyTrainingviewJwt } from '@tv/siku/auth';
import { describe, expect, it } from 'vitest';

const SECRET = 'test-signing-key-at-least-32-chars-long!!';
const ISSUER = 'trainingview-api';
const AUDIENCE = 'trainingview-client';
const NOW = 1_750_000_000; // epoch seconds fijo — el verificador acepta now inyectado

const NAME_ID = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function makeToken({
  alg = 'HS256',
  secret = SECRET,
  payload = {},
  tamperSignature = false,
}: {
  alg?: string;
  secret?: string;
  payload?: Record<string, unknown>;
  tamperSignature?: boolean;
} = {}): string {
  const fullPayload = {
    [NAME_ID]: 'user-123',
    iss: ISSUER,
    aud: AUDIENCE,
    nbf: NOW - 60,
    exp: NOW + 900,
    ...payload,
  };
  const header = b64url(JSON.stringify({ alg, typ: 'JWT' }));
  const body = b64url(JSON.stringify(fullPayload));
  let signature = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  if (tamperSignature) {
    signature = signature.slice(0, -2) + (signature.endsWith('AA') ? 'BB' : 'AA');
  }
  return `${header}.${body}.${signature}`;
}

const OPTS = {
  secret: SECRET,
  issuer: ISSUER,
  audience: AUDIENCE,
  nowEpochSeconds: NOW,
};

describe('verifyTrainingviewJwt', () => {
  it('acepta un token válido y devuelve el payload con el claim nameidentifier', () => {
    const result = verifyTrainingviewJwt(makeToken(), OPTS);
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.payload[NAME_ID]).toBe('user-123');
  });

  it('rechaza firma inválida (token manipulado)', () => {
    const result = verifyTrainingviewJwt(makeToken({ tamperSignature: true }), OPTS);
    expect(result).toEqual({ valid: false, reason: 'invalid signature' });
  });

  it('rechaza un token firmado con otra clave', () => {
    const result = verifyTrainingviewJwt(
      makeToken({ secret: 'otra-clave-distinta-32-chars-xxxxx' }),
      OPTS,
    );
    expect(result).toEqual({ valid: false, reason: 'invalid signature' });
  });

  it('rechaza alg none (algorithm confusion)', () => {
    const header = b64url(JSON.stringify({ alg: 'none', typ: 'JWT' }));
    const body = b64url(JSON.stringify({ [NAME_ID]: 'user-123', exp: NOW + 900 }));
    const result = verifyTrainingviewJwt(`${header}.${body}.`, OPTS);
    expect(result.valid).toBe(false);
  });

  it('rechaza alg distinto de HS256 aunque la firma HMAC fuera válida', () => {
    const result = verifyTrainingviewJwt(makeToken({ alg: 'RS256' }), OPTS);
    expect(result).toEqual({
      valid: false,
      reason: 'unsupported or missing alg',
    });
  });

  it('rechaza token expirado (fuera del clock skew)', () => {
    const result = verifyTrainingviewJwt(makeToken({ payload: { exp: NOW - 60 } }), OPTS);
    expect(result).toEqual({ valid: false, reason: 'token expired' });
  });

  it('acepta token expirado hace menos que el clock skew (default 30s)', () => {
    const result = verifyTrainingviewJwt(makeToken({ payload: { exp: NOW - 10 } }), OPTS);
    expect(result.valid).toBe(true);
  });

  it('rechaza token sin exp', () => {
    const result = verifyTrainingviewJwt(makeToken({ payload: { exp: undefined } }), OPTS);
    expect(result).toEqual({ valid: false, reason: 'missing exp' });
  });

  it('rechaza nbf en el futuro', () => {
    const result = verifyTrainingviewJwt(makeToken({ payload: { nbf: NOW + 300 } }), OPTS);
    expect(result).toEqual({ valid: false, reason: 'token not yet valid' });
  });

  it('rechaza issuer distinto', () => {
    const result = verifyTrainingviewJwt(makeToken({ payload: { iss: 'otro-emisor' } }), OPTS);
    expect(result).toEqual({ valid: false, reason: 'issuer mismatch' });
  });

  it('rechaza audience distinta', () => {
    const result = verifyTrainingviewJwt(makeToken({ payload: { aud: 'otra-app' } }), OPTS);
    expect(result).toEqual({ valid: false, reason: 'audience mismatch' });
  });

  it('acepta audience dentro de un array', () => {
    const result = verifyTrainingviewJwt(makeToken({ payload: { aud: ['x', AUDIENCE] } }), OPTS);
    expect(result.valid).toBe(true);
  });

  it('rechaza tokens malformados sin lanzar', () => {
    for (const bad of ['', 'a.b', 'a.b.c.d', 'ñ!.$$.%%', makeToken().replace('.', '')]) {
      const result = verifyTrainingviewJwt(bad, OPTS);
      expect(result.valid).toBe(false);
    }
  });

  it('rechaza con secret vacío (nunca "verifica" contra HMAC de clave vacía)', () => {
    const result = verifyTrainingviewJwt(makeToken(), { ...OPTS, secret: '' });
    expect(result).toEqual({ valid: false, reason: 'empty secret' });
  });
});
