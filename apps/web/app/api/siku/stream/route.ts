// POST /api/siku/stream — main agentic SSE endpoint (S1 session_generator today;
// S3/S4 land with their own phases). SIKU_SPEC.md §4.1.
//
// Node runtime required (kb-loader.ts reads files via `fs`) — do NOT add
// `export const runtime = 'edge'` here.

import { buildSystemPrompt } from '@tv/siku/prompt';
import { SikuContextSchema, SikuMessageSchema } from '@tv/siku/schemas';
import { createSseResponse, runSikuLoop } from '@tv/siku/streaming';
import { z } from 'zod';
import { MissingAnthropicKeyError, getAnthropicClient } from '../_lib/anthropic-client';
import { SikuAuthError, requireSikuAuth } from '../_lib/auth';
import { SIKU_RATE_LIMITS, checkRateLimit, rateLimitKey } from '../_lib/rate-limit';

export const runtime = 'nodejs';

const StreamRequestSchema = z.object({
  surface: z.enum(['session_generator', 'plan_mutator', 'monitoring_reader']),
  messages: z.array(SikuMessageSchema),
  context: SikuContextSchema,
});

export async function POST(request: Request): Promise<Response> {
  let auth: ReturnType<typeof requireSikuAuth>;
  try {
    auth = requireSikuAuth(request);
  } catch (err) {
    if (err instanceof SikuAuthError) {
      return Response.json({ error: err.message }, { status: 401 });
    }
    throw err;
  }

  const rateLimit = checkRateLimit(
    rateLimitKey('stream', auth.userId),
    SIKU_RATE_LIMITS.stream.limit,
    SIKU_RATE_LIMITS.stream.windowMs,
  );
  if (!rateLimit.allowed) {
    return Response.json(
      { error: 'Rate limit excedido' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    );
  }

  const body = StreamRequestSchema.safeParse(await request.json());
  if (!body.success) {
    return Response.json(
      { error: 'Invalid request body', issues: body.error.issues },
      { status: 400 },
    );
  }
  const { surface, messages, context } = body.data;
  if (context.userId !== auth.userId) {
    return Response.json(
      { error: 'userId del contexto no coincide con el token' },
      { status: 403 },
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
      return Response.json({ error: err.message }, { status: 503 });
    }
    throw err;
  }

  return createSseResponse(async (writer, signal) => {
    await runSikuLoop({ anthropic, systemPrompt, context, messages, tier, writer, signal });
  });
}
