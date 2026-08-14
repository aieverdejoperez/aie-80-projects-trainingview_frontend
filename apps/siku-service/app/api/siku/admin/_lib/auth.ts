// Auth service-to-service de los endpoints admin (SIKU_SPEC §13.5). Mismo patrón
// exacto que mcp/auth.ts pero con secreto propio `SIKU_ADMIN_SECRET`: el llamante es
// el SERVIDOR del back-office (proxy BFF con el secreto server-side), nunca el browser
// del operador — el JWT de operadores lo emite BackofficeApi y este servicio no lo
// conoce (y la regla dura es que SIKU no le pide nada a Pedro).
//
// Fail-closed: sin `SIKU_ADMIN_SECRET` configurado, la API admin está DESHABILITADA
// (501). Comparación en tiempo constante para no filtrar el secreto por timing.

import { timingSafeEqual } from 'node:crypto';

export type AdminAuthResult = { ok: true } | { ok: false; status: number; message: string };

/** Comparación en tiempo constante (longitudes distintas → false sin comparar bytes). */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Valida el header Authorization contra el secreto configurado.
 * - secret ausente → 501 (admin no habilitado): honesto, la API está OFF por defecto.
 * - header ausente/mal formado o secreto que no coincide → 401.
 */
export function checkAdminAuth(
  authHeader: string | null,
  secret: string | undefined,
): AdminAuthResult {
  if (!secret) {
    return {
      ok: false,
      status: 501,
      message: 'La API de administración no está habilitada en este servicio',
    };
  }
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;
  if (!token || !safeEqual(token, secret)) {
    return {
      ok: false,
      status: 401,
      message: 'Credenciales de administración inválidas',
    };
  }
  return { ok: true };
}
