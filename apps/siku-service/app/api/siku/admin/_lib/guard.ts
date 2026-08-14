// Guard compartido de TODOS los endpoints admin: auth por secreto (fail-closed) +
// rate-limit service-level + BD obligatoria. A diferencia del resto del servicio, un
// endpoint admin SIN BD no degrada a no-op: el panel entero existe para leer el
// Postgres propio — sin él respondemos 503 NO_DATABASE honesto.
//
// Sin CORS a propósito: el único caller legítimo es el servidor del back-office (proxy
// BFF con el secreto); un browser jamás llama aquí directamente.

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import type { Pool } from 'pg';
import { getPool } from '../../_lib/db';
import { SIKU_RATE_LIMITS, checkRateLimit } from '../../_lib/rate-limit';
import { checkAdminAuth } from './auth';

/** Key service-level: el caller es UN servidor (el BFF), no usuarios individuales. */
const ADMIN_RATE_KEY = 'siku:admin:service';

export function jsonError(error: string, status: number, headers?: HeadersInit): Response {
  return Response.json({ error }, { status, headers });
}

/** null nunca: o pasa (pool listo) o devuelve la Response de error ya construida. */
export async function adminGuard(request: Request): Promise<{ pool: Pool } | Response> {
  const auth = checkAdminAuth(request.headers.get('authorization'), process.env.SIKU_ADMIN_SECRET);
  if (!auth.ok) return jsonError(auth.message, auth.status);

  const rateLimit = await checkRateLimit(
    ADMIN_RATE_KEY,
    SIKU_RATE_LIMITS.admin.limit,
    SIKU_RATE_LIMITS.admin.windowMs,
  );
  if (!rateLimit.allowed) {
    return jsonError('Rate limit excedido', 429, {
      'Retry-After': String(rateLimit.retryAfterSeconds),
    });
  }

  const pool = getPool();
  if (!pool) return jsonError('NO_DATABASE', 503);

  return { pool };
}
