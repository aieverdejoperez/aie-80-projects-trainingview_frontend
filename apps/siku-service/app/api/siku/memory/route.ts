// GET/DELETE /api/siku/memory — transparencia y borrado RGPD de la memoria por atleta
// (SIKU_LEARNING_SPEC.md §4.3 — F4). Misma auth (requireSikuAuth), mismo CORS y mismo
// rate-limit in-memory que /stream y /feedback.
//
// ⚠️ Estos dos verbos funcionan TAMBIÉN con el gate DPIA apagado
// (SIKU_ATHLETE_MEMORY_ENABLED, default OFF): leer y borrar lo propio es un derecho
// RGPD (acceso/supresión) independiente de que la captura esté activa. El gate solo
// bloquea aprender e inyectar al prompt (_lib/athlete-memory.ts).
//
// - GET: "lo que SIKU sabe de mí", legible (facts + consent_at + enabled). Solo del
//   userId del token — nadie puede leer memoria ajena.
// - DELETE: borrado TOTAL inmediato de la fila (facts + consentimiento). Un fallo de
//   BD responde 503, JAMÁS un falso "borrado".

import type { SikuMemoryDeleteResponse, SikuMemoryResponse } from '@tv/siku/schemas';
import {
  deleteAthleteMemory,
  isAthleteMemoryEnabled,
  readAthleteMemory,
} from '../_lib/athlete-memory';
import { MissingJwtSecretError, SikuAuthError, requireSikuAuth } from '../_lib/auth';
import { handlePreflight, withCors } from '../_lib/cors';
import { SIKU_RATE_LIMITS, checkRateLimit, rateLimitKey } from '../_lib/rate-limit';

export const runtime = 'nodejs';

export function OPTIONS(request: Request): Response {
  return handlePreflight(request, 'GET, DELETE, OPTIONS');
}

/** Auth + rate-limit compartidos por ambos verbos; null = pasa, Response = error listo. */
async function guard(request: Request): Promise<{ userId: string } | Response> {
  let auth: ReturnType<typeof requireSikuAuth>;
  try {
    auth = requireSikuAuth(request);
  } catch (err) {
    if (err instanceof SikuAuthError) {
      return withCors(Response.json({ error: err.message }, { status: 401 }), request);
    }
    if (err instanceof MissingJwtSecretError) {
      return withCors(Response.json({ error: err.message }, { status: 503 }), request);
    }
    throw err;
  }

  // GET y DELETE comparten bucket: son la misma superficie (Ajustes) y el límite de
  // §11 es por endpoint-group, igual que stream/daily/feedback.
  const rateLimit = await checkRateLimit(
    rateLimitKey('memory', auth.userId),
    SIKU_RATE_LIMITS.memory.limit,
    SIKU_RATE_LIMITS.memory.windowMs,
  );
  if (!rateLimit.allowed) {
    return withCors(
      Response.json(
        { error: 'Rate limit excedido' },
        {
          status: 429,
          headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
        },
      ),
      request,
    );
  }

  return { userId: auth.userId };
}

export async function GET(request: Request): Promise<Response> {
  const guarded = await guard(request);
  if (guarded instanceof Response) return guarded;

  try {
    const memory = await readAthleteMemory(guarded.userId);
    const body: SikuMemoryResponse = {
      schema_version: '1',
      enabled: isAthleteMemoryEnabled(),
      consent_at: memory.consentAt,
      updated_at: memory.updatedAt,
      facts: memory.facts,
    };
    return withCors(Response.json(body, { status: 200 }), request);
  } catch (err) {
    console.error('[siku] GET /api/siku/memory falló:', err instanceof Error ? err.message : err);
    return withCors(
      Response.json({ error: 'Memoria no disponible temporalmente' }, { status: 503 }),
      request,
    );
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const guarded = await guard(request);
  if (guarded instanceof Response) return guarded;

  try {
    await deleteAthleteMemory(guarded.userId);
    const body: SikuMemoryDeleteResponse = {
      schema_version: '1',
      deleted: true,
    };
    return withCors(Response.json(body, { status: 200 }), request);
  } catch (err) {
    console.error(
      '[siku] DELETE /api/siku/memory falló (NO se confirma el borrado):',
      err instanceof Error ? err.message : err,
    );
    return withCors(
      Response.json({ error: 'No se pudo completar el borrado — reintenta' }, { status: 503 }),
      request,
    );
  }
}
