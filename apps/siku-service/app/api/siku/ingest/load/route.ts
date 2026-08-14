// POST /api/siku/ingest/load — ingesta de la carga de entrenamiento REAL del atleta
// (SIKU_SPEC.md §9 — ingesta propia). Dominio PROPIO de SIKU: SIKU no le pide NADA a
// Pedro; el CLIENTE empuja el snapshot de carga que ya tiene (el dashboard de apps/web
// ya calcula CTL/ATL/TSB) y SIKU lo guarda en su Postgres propio (athlete_load) para
// razonar en /daily y en el tool athlete.get_load. Misma auth (requireSikuAuth), mismo
// CORS y mismo rate-limit que /feedback.
//
// Semántica FIRE-AND-FORGET: valida shape + auth y responde 202 SIEMPRE que el snapshot
// sea válido — la escritura en Postgres ocurre en background y jamás bloquea la respuesta.
// El día lo estampa el SERVIDOR (todayUtc): la carga es "a fecha de hoy", sin líos de
// timezone cliente/servidor. Sin SIKU_DATABASE_URL la persistencia es no-op con log
// (degradación §11.1) y el 202 se mantiene.

import { AthleteLoadIngestSchema } from '@tv/siku/schemas';
import { saveAthleteLoad } from '../../_lib/athlete-load';
import { MissingJwtSecretError, SikuAuthError, requireSikuAuth } from '../../_lib/auth';
import { handlePreflight, withCors } from '../../_lib/cors';
import { todayUtc } from '../../_lib/daily-cache';
import { SIKU_RATE_LIMITS, checkRateLimit, rateLimitKey } from '../../_lib/rate-limit';

export const runtime = 'nodejs';

// Un snapshot de carga es pequeño (métricas agregadas + una last_session); 256 KB es
// techo holgado, mismo criterio que /feedback.
const MAX_BODY_BYTES = 256_000;

export function OPTIONS(request: Request): Response {
  return handlePreflight(request);
}

export async function POST(request: Request): Promise<Response> {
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

  const contentLength = Number(request.headers.get('content-length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) {
    return withCors(
      Response.json({ error: 'Request body demasiado grande' }, { status: 413 }),
      request,
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return withCors(Response.json({ error: 'Body no es JSON válido' }, { status: 400 }), request);
  }

  const body = AthleteLoadIngestSchema.safeParse(rawBody);
  if (!body.success) {
    return withCors(
      Response.json({ error: 'Invalid athlete load', issues: body.error.issues }, { status: 400 }),
      request,
    );
  }

  // Igual que en /feedback: el hit de rate-limit se registra tras validar — un body
  // basura no consume cuota.
  const rateLimit = await checkRateLimit(
    rateLimitKey('ingest', auth.userId),
    SIKU_RATE_LIMITS.ingest.limit,
    SIKU_RATE_LIMITS.ingest.windowMs,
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

  // Escritura en background — el día lo estampa el servidor y saveAthleteLoad nunca
  // lanza (catch+log interno), así que el 202 jamás espera a la BD.
  void saveAthleteLoad(auth.userId, todayUtc(), body.data);

  return withCors(Response.json({ accepted: true }, { status: 202 }), request);
}
