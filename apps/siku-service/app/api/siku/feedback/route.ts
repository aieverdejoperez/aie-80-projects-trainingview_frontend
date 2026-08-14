// POST /api/siku/feedback — captura de feedback de usuario sobre turnos de SIKU
// (SIKU_LEARNING_SPEC.md §2.3 — F1). Misma auth (requireSikuAuth), mismo CORS y mismo
// rate-limit in-memory que /stream.
//
// Semántica FIRE-AND-FORGET: el cliente emite sin esperar (sendBeacon/fetch sin await),
// así que este endpoint valida el shape + auth y responde 202 SIEMPRE que el evento sea
// válido — la escritura en Postgres (con verificación anti-spoofing de ownership del
// turn_id) ocurre en background y jamás bloquea la respuesta. Sin SIKU_DATABASE_URL la
// persistencia es no-op con log (degradación §11.1) y el 202 se mantiene.

import { FeedbackEventSchema } from '@tv/siku/schemas';
import { MissingJwtSecretError, SikuAuthError, requireSikuAuth } from '../_lib/auth';
import { handlePreflight, withCors } from '../_lib/cors';
import { persistFeedback } from '../_lib/persistence';
import { SIKU_RATE_LIMITS, checkRateLimit, rateLimitKey } from '../_lib/rate-limit';

export const runtime = 'nodejs';

// Un feedback event es pequeño (edit_diff ≤ 200 IRDiffs); 256 KB es techo holgado.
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

  const body = FeedbackEventSchema.safeParse(rawBody);
  if (!body.success) {
    return withCors(
      Response.json(
        { error: 'Invalid feedback event', issues: body.error.issues },
        { status: 400 },
      ),
      request,
    );
  }

  // Igual que en /stream: el hit de rate-limit se registra tras validar — un body
  // basura no consume cuota.
  const rateLimit = await checkRateLimit(
    rateLimitKey('feedback', auth.userId),
    SIKU_RATE_LIMITS.feedback.limit,
    SIKU_RATE_LIMITS.feedback.windowMs,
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

  // Escritura en background — persistFeedback nunca lanza (catch+log interno) y hace
  // el check de ownership del turn_id antes de insertar (anti-spoofing §2.3).
  void persistFeedback(auth.userId, body.data);

  return withCors(Response.json({ accepted: true }, { status: 202 }), request);
}
