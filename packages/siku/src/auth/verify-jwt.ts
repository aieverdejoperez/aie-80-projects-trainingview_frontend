// Verificación HS256 del access token emitido por AppApi.
//
// [v1.3, SIKU_SPEC.md §4.1] Los endpoints de SIKU los construye el equipo frontend,
// así que la verificación de firma se implementa aquí — con la MISMA clave simétrica
// (`Jwt:SigningKey`, backend/src/Apps/AppApi/IdentityAccess/JwtTokenService.cs:
// HmacSha256 + issuer/audience de appsettings) compartida vía variable de entorno.
// Sin dependencias externas: node:crypto. Este módulo NO puede entrar en un bundle
// de navegador — vive en el subpath `@tv/siku/auth`, que apps/web nunca importa.
//
// Trade-off aceptado de la clave simétrica: quien la posee puede EMITIR tokens,
// no solo verificarlos — siku-service pasa a ser del mismo nivel de confianza que
// AppApi. El upgrade a firma asimétrica (RS256/JWKS) requeriría cambiar el emisor
// (backend, Pedro) y queda como mejora futura en el spec.

import { createHmac, timingSafeEqual } from 'node:crypto';

export interface VerifyJwtOptions {
  /** Clave simétrica compartida con AppApi (`Jwt:SigningKey`). */
  secret: string;
  /** Si se pasa, el claim `iss` debe coincidir exactamente. */
  issuer?: string;
  /** Si se pasa, el claim `aud` debe coincidir (string o incluido en el array). */
  audience?: string;
  /** Tolerancia de reloj para exp/nbf. Default 30s. */
  clockSkewSeconds?: number;
  /** Epoch seconds "ahora" — inyectable para tests. Default Date.now()/1000. */
  nowEpochSeconds?: number;
}

export type VerifyJwtResult =
  | { valid: true; payload: Record<string, unknown> }
  | { valid: false; reason: string };

function base64UrlToBuffer(segment: string): Buffer | null {
  // Rechaza chars fuera del alfabeto base64url — Buffer.from es laxo y los ignora,
  // lo que permitiría firmas "casi iguales" con basura appendeada.
  if (!/^[A-Za-z0-9_-]*$/.test(segment)) return null;
  try {
    return Buffer.from(segment, 'base64url');
  } catch {
    return null;
  }
}

function decodeJsonSegment(segment: string): Record<string, unknown> | null {
  const buf = base64UrlToBuffer(segment);
  if (!buf) return null;
  try {
    const parsed: unknown = JSON.parse(buf.toString('utf8'));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Verifica firma HS256 + exp/nbf (+ iss/aud opcionales) de un JWT compacto.
 * Nunca lanza: devuelve `{ valid: false, reason }` para cualquier token inválido.
 */
export function verifyTrainingviewJwt(token: string, options: VerifyJwtOptions): VerifyJwtResult {
  const { secret, issuer, audience } = options;
  const clockSkew = options.clockSkewSeconds ?? 30;
  const now = options.nowEpochSeconds ?? Math.floor(Date.now() / 1000);

  if (!secret) return { valid: false, reason: 'empty secret' };

  const parts = token.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    return { valid: false, reason: 'malformed token' };
  }
  const [headerSegment, payloadSegment, signatureSegment] = parts;

  // Pin del algoritmo ANTES de tocar la firma: acepta HS256 y nada más. Un `alg`
  // distinto ("none", "RS256"…) es el vector clásico de algorithm-confusion.
  const header = decodeJsonSegment(headerSegment);
  if (!header || header.alg !== 'HS256') {
    return { valid: false, reason: 'unsupported or missing alg' };
  }

  const expected = createHmac('sha256', secret)
    .update(`${headerSegment}.${payloadSegment}`)
    .digest();
  const received = base64UrlToBuffer(signatureSegment);
  if (!received || received.length !== expected.length || !timingSafeEqual(expected, received)) {
    return { valid: false, reason: 'invalid signature' };
  }

  const payload = decodeJsonSegment(payloadSegment);
  if (!payload) return { valid: false, reason: 'malformed payload' };

  // JwtTokenService siempre setea expires — un token sin exp no es nuestro.
  if (typeof payload.exp !== 'number') return { valid: false, reason: 'missing exp' };
  if (now >= payload.exp + clockSkew) return { valid: false, reason: 'token expired' };

  if (typeof payload.nbf === 'number' && now < payload.nbf - clockSkew) {
    return { valid: false, reason: 'token not yet valid' };
  }

  if (issuer !== undefined && payload.iss !== issuer) {
    return { valid: false, reason: 'issuer mismatch' };
  }

  if (audience !== undefined) {
    const aud = payload.aud;
    const matches = Array.isArray(aud) ? aud.includes(audience) : aud === audience;
    if (!matches) return { valid: false, reason: 'audience mismatch' };
  }

  return { valid: true, payload };
}
