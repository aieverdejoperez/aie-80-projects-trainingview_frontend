// POST /api/siku/stream — main agentic SSE endpoint (S1 session_generator today;
// S3/S4 land with their own phases). SIKU_SPEC.md §4.1.
//
// Node runtime required (kb-loader.ts reads files via `fs`) — do NOT add
// `export const runtime = 'edge'` here.
//
// [v1.2] Moved out of apps/web into this standalone service (SIKU_SPEC.md §2.1) —
// callers are now cross-origin, hence the CORS handling (see ../_lib/cors.ts) that
// didn't exist when this route was same-origin.

import { buildSystemPrompt } from '@tv/siku/prompt';
import { SikuContextSchema, SikuMessageSchema } from '@tv/siku/schemas';
import { createSseResponse, runSikuLoop } from '@tv/siku/streaming';
import { z } from 'zod';
import { MissingAnthropicKeyError, getAnthropicClient } from '../_lib/anthropic-client';
import { SikuAuthError, requireSikuAuth } from '../_lib/auth';
import { handlePreflight, withCors } from '../_lib/cors';
import { SIKU_RATE_LIMITS, checkRateLimit, rateLimitKey } from '../_lib/rate-limit';

export const runtime = 'nodejs';

const StreamRequestSchema = z.object({
  surface: z.enum(['session_generator', 'plan_mutator', 'monitoring_reader']),
  messages: z.array(SikuMessageSchema),
  context: SikuContextSchema,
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
    throw err;
  }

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

  const body = StreamRequestSchema.safeParse(await request.json());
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

  // First turn (single user message) generates fresh → T2. Refine turns → T1
  // (context already built, cheaper model suffices) — SIKU_SPEC.md §5.
  const tier = messages.length <= 1 ? 'T2' : 'T1';
  const systemPrompt = buildSystemPrompt(context, surface);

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
    await runSikuLoop({ anthropic, systemPrompt, context, messages, tier, writer, signal });
  });
  return withCors(response, request);
}
