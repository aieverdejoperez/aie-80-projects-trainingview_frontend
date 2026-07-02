// Server-side auth for Siku's Next.js Route Handlers.
//
// [v1.2, SIKU_SPEC.md §2.1/§4.1] This service has no server-readable session cookie —
// every client (apps/web, the external app, future S5 MCP) carries identity as
// `Authorization: Bearer <token>`, the same in-memory access token pattern apps/web's
// own lib/api/client.ts uses against Pedro's AppApi.
//
// [v1.3] La firma HS256 del token SÍ se verifica aquí (verifyTrainingviewJwt en
// @tv/siku/auth) con la misma clave simétrica del emisor (`Jwt:SigningKey` de AppApi,
// compartida vía SIKU_JWT_SECRET). Antes solo se decodificaba — cualquier token
// fabricado consumía llamadas LLM pagadas con bucket de rate-limit propio. El
// razonamiento antiguo ("el trust boundary es AppApi") solo cubría los tools que
// proxean a AppApi; la llamada al LLM en sí nunca pasa por allí.
//
// Claim name confirmed against backend/src/Apps/AppApi/IdentityAccess/JwtTokenService.cs
// (`ClaimTypes.NameIdentifier`, written verbatim as the JWT claim key since the token
// is built from raw `Claim` objects, no ASP.NET short-name remapping applied).

import { verifyTrainingviewJwt } from '@tv/siku/auth';

const NAME_IDENTIFIER_CLAIM =
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';

// Deben coincidir con el bloque Jwt de appsettings del AppApi emisor. Overridables
// por env para apuntar a otro emisor sin tocar código.
const DEFAULT_ISSUER = 'trainingview-api';
const DEFAULT_AUDIENCE = 'trainingview-client';

export class SikuAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SikuAuthError';
  }
}

/** SIKU_JWT_SECRET sin configurar: error de despliegue, no del cliente (503, no 401). */
export class MissingJwtSecretError extends Error {
  constructor() {
    super('SIKU_JWT_SECRET no está configurada — el servicio no puede verificar tokens');
    this.name = 'MissingJwtSecretError';
  }
}

export interface SikuAuthContext {
  userId: string;
  /** Forward verbatim (unmodified) when a tool proxies to Pedro's AppApi. */
  bearerToken: string;
}

/**
 * Throws SikuAuthError (caller maps it to a 401) for missing/invalid/expired tokens,
 * or MissingJwtSecretError (503) when the service itself is misconfigured.
 */
export function requireSikuAuth(request: Request): SikuAuthContext {
  const header = request.headers.get('authorization');
  const bearerToken = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;
  if (!bearerToken) {
    throw new SikuAuthError('Missing Authorization header');
  }

  const secret = process.env.SIKU_JWT_SECRET;
  if (!secret) {
    throw new MissingJwtSecretError();
  }

  const result = verifyTrainingviewJwt(bearerToken, {
    secret,
    issuer: process.env.SIKU_JWT_ISSUER || DEFAULT_ISSUER,
    audience: process.env.SIKU_JWT_AUDIENCE || DEFAULT_AUDIENCE,
  });
  if (!result.valid) {
    // El motivo exacto (firma, exp, iss…) se queda en el server: al cliente le basta
    // un 401 genérico y el detalle solo ayudaría a un atacante iterando tokens.
    console.warn('[siku] auth: token rechazado —', result.reason);
    throw new SikuAuthError('Invalid or expired access token');
  }

  const userId = result.payload[NAME_IDENTIFIER_CLAIM];
  if (typeof userId !== 'string' || userId.length === 0) {
    throw new SikuAuthError('Access token has no nameidentifier claim');
  }

  return { userId, bearerToken };
}
