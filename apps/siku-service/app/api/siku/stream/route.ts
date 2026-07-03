// POST /api/siku/stream — main agentic SSE endpoint (S1 session_generator today;
// S3/S4 land with their own phases). SIKU_SPEC.md §4.1.
//
// Node runtime required (kb-loader.ts reads files via `fs`) — do NOT add
// `export const runtime = 'edge'` here.
//
// [v1.2] Moved out of apps/web into this standalone service (SIKU_SPEC.md §2.1) —
// callers are now cross-origin, hence the CORS handling (see ../_lib/cors.ts) that
// didn't exist when this route was same-origin.

import { decideInitialTier } from '@tv/siku';
import { buildSystemPrompt } from '@tv/siku/prompt';
import {
  SessionBlockSchema,
  SikuContextSchema,
  type SikuMessage,
  SikuMessageSchema,
} from '@tv/siku/schemas';
import { createSseResponse, runSikuLoop } from '@tv/siku/streaming';
import { z } from 'zod';
import { MissingAnthropicKeyError, getAnthropicClient } from '../_lib/anthropic-client';
import { MissingJwtSecretError, SikuAuthError, requireSikuAuth } from '../_lib/auth';
import { handlePreflight, withCors } from '../_lib/cors';
import { emitPatternCacheHit, findServablePattern, persistCachedTurn } from '../_lib/pattern-cache';
import { persistTurn } from '../_lib/persistence';
import { SIKU_RATE_LIMITS, checkRateLimit, rateLimitKey } from '../_lib/rate-limit';

export const runtime = 'nodejs';

// Límite de tamaño del body (bytes) — un payload mayor se rechaza con 413 antes de
// parsear JSON. Complementa (no sustituye) los límites estructurales del schema.
const MAX_BODY_BYTES = 1_000_000;

/** Longitud máxima de cada texto individual (mensaje string o bloque `text`). */
const MAX_TEXT_CHARS = 10_000;

function textWithinLimit(content: SikuMessage['content']): boolean {
  if (typeof content === 'string') return content.length <= MAX_TEXT_CHARS;
  return content.every((block) => block.type !== 'text' || block.text.length <= MAX_TEXT_CHARS);
}

// Límites estructurales sobre los schemas compartidos de @tv/siku (que se mantienen
// sin límites porque también valida el cliente): 40 mensajes ≈ el doble del máximo de
// 20 turnos que el cliente conserva (SIKU_SPEC.md §4.1); 50 bloques activos y 10k
// chars por texto están muy por encima de cualquier sesión real.
const StreamRequestSchema = z.object({
  surface: z.enum(['session_generator', 'plan_mutator', 'monitoring_reader']),
  messages: z
    .array(
      SikuMessageSchema.refine((m) => textWithinLimit(m.content), {
        message: `Cada texto debe tener como máximo ${MAX_TEXT_CHARS} caracteres`,
      }),
    )
    .max(40),
  context: SikuContextSchema.extend({
    activeSessionBlocks: z.array(SessionBlockSchema).max(50).optional(),
  }),
});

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
      // Fallo de configuración del despliegue, no del cliente — mismo patrón que
      // MissingAnthropicKeyError más abajo.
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

  // Un body que no es JSON haría lanzar a request.json() → 500 pelado de Next SIN
  // cabeceras CORS (el navegador ni podría leer el error). Se captura y se responde
  // 400 con CORS como cualquier otro error de validación.
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return withCors(Response.json({ error: 'Body no es JSON válido' }, { status: 400 }), request);
  }

  const body = StreamRequestSchema.safeParse(rawBody);
  if (!body.success) {
    return withCors(
      Response.json({ error: 'Invalid request body', issues: body.error.issues }, { status: 400 }),
      request,
    );
  }
  const { surface, messages, context } = body.data;
  if (context.userId !== auth.userId) {
    return withCors(
      Response.json({ error: 'userId del contexto no coincide con el token' }, { status: 403 }),
      request,
    );
  }

  // El hit de rate-limit se registra DESPUÉS de validar body + userId: un body basura
  // (que nunca llega al LLM) no debe consumir cuota del usuario.
  const rateLimit = checkRateLimit(
    rateLimitKey('stream', auth.userId),
    SIKU_RATE_LIMITS.stream.limit,
    SIKU_RATE_LIMITS.stream.windowMs,
  );
  if (!rateLimit.allowed) {
    return withCors(
      Response.json(
        { error: 'Rate limit excedido' },
        { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
      ),
      request,
    );
  }

  const systemPrompt = buildSystemPrompt(context, surface);

  // [F3, SIKU_LEARNING_SPEC.md §3.3] Cortocircuito del pattern cache ANTES de decidir
  // tier y de tocar Anthropic — SOLO para generate de primer turno en S1 con pattern
  // key exacta, patrón `active` y kb_version vigente. Cualquier miss/error/kill-switch
  // (SIKU_PATTERN_CACHE=off) o ausencia de SIKU_DATABASE_URL sigue el camino LLM
  // normal intacto. El turno servido cuesta 0 tokens y se persiste con marca de origen
  // (model 'pattern-cache', tier 'cached') + usage_ledger.cache_hits++.
  const cachedPattern = await findServablePattern({ surface, messages, context, systemPrompt });
  if (cachedPattern) {
    const turnId = globalThis.crypto.randomUUID();
    void persistCachedTurn({ userId: auth.userId, surface, context, hit: cachedPattern, turnId });
    const cacheResponse = createSseResponse(async (writer) => {
      emitPatternCacheHit(writer, cachedPattern, turnId);
    });
    return withCors(cacheResponse, request);
  }

  // [F2, SIKU_LEARNING_SPEC.md §6.2] Tier inicial según la política versionada
  // (routing-policy.ts) — hereda la heurística de SIKU_SPEC.md §5 (primer turno → T2,
  // refine → T1). El escalado en fallo (Router v2 §6.1) vive dentro de runSikuLoop.
  const tier = decideInitialTier(surface, messages.length);

  let anthropic: ReturnType<typeof getAnthropicClient>;
  try {
    anthropic = getAnthropicClient();
  } catch (err) {
    if (err instanceof MissingAnthropicKeyError) {
      return withCors(Response.json({ error: err.message }, { status: 503 }), request);
    }
    throw err;
  }

  const response = createSseResponse(async (writer, signal) => {
    await runSikuLoop({
      anthropic,
      systemPrompt,
      context,
      messages,
      tier,
      writer,
      signal,
      // [F1, SIKU_LEARNING_SPEC.md §2.4] Telemetría del turno → siku_turns (incluye el
      // audit trail §12.3 en tool_calls) + usage_ledger (§11.1). Fire-and-forget:
      // persistTurn nunca lanza (catch+log interno) y sin SIKU_DATABASE_URL es no-op
      // — jamás bloquea ni rompe el stream.
      onTurnComplete: (summary) => {
        void persistTurn({
          userId: auth.userId,
          surface,
          context,
          messages,
          systemPrompt,
          summary,
        });
      },
    });
  });
  return withCors(response, request);
}
