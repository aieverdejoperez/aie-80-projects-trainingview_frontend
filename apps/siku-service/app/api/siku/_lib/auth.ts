// Server-side auth for Siku's Next.js Route Handlers.
//
// [v1.2, SIKU_SPEC.md §2.1/§4.1] This service has no server-readable session cookie —
// every client (apps/web, the external app, future S5 MCP) carries identity as
// `Authorization: Bearer <token>`, the same in-memory access token pattern apps/web's
// own lib/api/client.ts uses against Pedro's AppApi.
//
// This module does NOT verify the JWT signature. That trust boundary belongs to
// Pedro's AppApi, which re-validates the same token on every proxied tool call. The
// decoded `userId` here is used ONLY for rate-limiting and audit logging, never as an
// authorization decision.
//
// Claim name confirmed against backend/src/Apps/AppApi/IdentityAccess/JwtTokenService.cs
// (`ClaimTypes.NameIdentifier`, written verbatim as the JWT claim key since the token
// is built from raw `Claim` objects, no ASP.NET short-name remapping applied).

const NAME_IDENTIFIER_CLAIM =
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier';

export class SikuAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SikuAuthError';
  }
}

export interface SikuAuthContext {
  userId: string;
  /** Forward verbatim (unmodified) when a tool proxies to Pedro's AppApi. */
  bearerToken: string;
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length < 2 || !parts[1]) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Throws SikuAuthError (caller maps it to a 401) when the request has no usable Bearer token. */
export function requireSikuAuth(request: Request): SikuAuthContext {
  const header = request.headers.get('authorization');
  const bearerToken = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;
  if (!bearerToken) {
    throw new SikuAuthError('Missing Authorization header');
  }

  const payload = decodeJwtPayload(bearerToken);
  const userId = payload?.[NAME_IDENTIFIER_CLAIM];
  if (typeof userId !== 'string' || userId.length === 0) {
    throw new SikuAuthError('Access token has no nameidentifier claim');
  }

  return { userId, bearerToken };
}
