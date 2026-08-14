// Auth service-to-service del endpoint MCP (SIKU_SPEC.md §13.2). A diferencia del resto
// del servicio (JWT HS256 per-usuario, _lib/auth.ts), MCP se autentica con un SECRETO
// COMPARTIDO `SIKU_MCP_SECRET` — el llamante es la plataforma de monitoring / app externa,
// no un usuario final (SIKU_SPEC.md línea 953: el secreto autentica al CALLER, no a un
// usuario, por eso las tools MCP son read-only y jamás piden confirmación humana).
//
// Fail-closed: sin `SIKU_MCP_SECRET` configurado el endpoint está DESHABILITADO (501) —
// nunca abierto por defecto. Comparación en tiempo constante para no filtrar el secreto
// por timing.

import { timingSafeEqual } from 'node:crypto';

export type McpAuthResult = { ok: true } | { ok: false; status: number; message: string };

/** Comparación en tiempo constante (longitudes distintas → false sin comparar bytes). */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Valida el header Authorization contra el secreto configurado.
 * - secret ausente → 501 (MCP no habilitado): honesto, el endpoint está OFF por defecto.
 * - header ausente/mal formado o secreto que no coincide → 401.
 */
export function checkMcpAuth(authHeader: string | null, secret: string | undefined): McpAuthResult {
  if (!secret) {
    return {
      ok: false,
      status: 501,
      message: 'MCP no está habilitado en este servicio',
    };
  }
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;
  if (!token || !safeEqual(token, secret)) {
    return { ok: false, status: 401, message: 'Credenciales MCP inválidas' };
  }
  return { ok: true };
}
