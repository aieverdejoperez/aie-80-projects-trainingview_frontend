// MSW handler for POST /api/siku/stream (SIKU_SPEC.md §15). [v1.2] apps/siku-service
// is now a separate origin from apps/web — must match the SAME absolute URL
// use-siku-stream.ts actually fetches, or MSW won't intercept and the request falls
// through to the real network (memory: MSW handlers must mirror the exact URL the
// caller uses, never assume same-origin).
//
// Deterministic sequence for UI/E2E testing: text_delta chunks → text_done → metadata →
// tool_call + tool_frontend for `session.apply_blocks` with a fixture SessionBlock[].
// Skips modeling the internal server-tool round-trip (session.generate/validate) that
// the real route runs before deciding to call the frontend tool — that's server-only
// behavior, not observable from the client either way; what the client (and this mock)
// cares about is the `tool_frontend` moment where the user has to confirm.

import { env } from '@/lib/env';
import { type SSEWriter, createSseResponse } from '@tv/siku';
import { http } from 'msw';
import streamGenerateFixture from './fixtures/stream-generate.json';

// Mismo fallback que use-siku-stream.ts — misma fuente (env.NEXT_PUBLIC_SIKU_SERVICE_URL).
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

const GENERATE_REPLY =
  'He generado una sesión de natación con calentamiento suave y una serie principal en Z3. ¿Quieres que la aplique?';
const APPLIED_REPLY = '¡Perfecto! He aplicado los bloques a tu sesión.';

async function streamText(writer: SSEWriter, text: string): Promise<void> {
  for (const word of text.split(' ')) {
    writer.send({ type: 'text_delta', delta: `${word} ` });
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
  writer.send({ type: 'text_done', text });
  writer.send({
    type: 'metadata',
    model: 'mock',
    tier: 'T2',
    inputTokens: 0,
    outputTokens: 0,
    // [F1] turnId como en el motor real (agentic-loop.ts) — ancla del feedback capture;
    // el mock del feedback endpoint valida que sea un UUID de verdad.
    turnId: crypto.randomUUID(),
  });
}

/**
 * [Mock fidelity note] A dumb "always propose apply_blocks" mock would make
 * useSikuStream's per-protocol continuation (§6 "Client reconnection") loop forever:
 * every follow-up POST after the user confirms would get the same tool_frontend event
 * again, reopening the confirm modal. Branch on whether the history already contains a
 * tool_result — real Claude wouldn't re-propose the same mutation right after being
 * told it was applied.
 */
async function produceMockStream(writer: SSEWriter, alreadyApplied: boolean): Promise<void> {
  if (alreadyApplied) {
    await streamText(writer, APPLIED_REPLY);
    writer.send({ type: 'done' });
    return;
  }

  await streamText(writer, GENERATE_REPLY);

  const toolCallId = `mock-tool-${Date.now()}`;
  const diff = streamGenerateFixture.blocks.flatMap((block) =>
    (block.nodes ?? []).map((node) => ({
      node_id: node.id,
      action: 'added' as const,
      after: node,
      description: `Nodo añadido: ${node.id}`,
    })),
  );
  const input = { blocks: streamGenerateFixture.blocks, diff, requires_confirmation: true };

  writer.send({ type: 'tool_call', id: toolCallId, name: 'session.apply_blocks', input });
  writer.send({ type: 'tool_frontend', id: toolCallId, name: 'session.apply_blocks', input });
}

interface StreamRequestBody {
  messages?: Array<{ role: string }>;
}

export const sikuStreamHandlers = [
  http.post(`${SIKU_SERVICE_URL}/api/siku/stream`, async ({ request }) => {
    const body = (await request.json()) as StreamRequestBody;
    // Solo cuentan los mensajes `tool` POSTERIORES al último mensaje `user`: un
    // apply de un turno anterior no debe dejar el mock pegado en "aplicada" para
    // siempre (imposibilitaría probar un segundo generate en el mismo chat).
    const msgs = body.messages ?? [];
    const lastUserIdx = msgs.map((m) => m.role).lastIndexOf('user');
    const alreadyApplied = msgs.slice(lastUserIdx + 1).some((m) => m.role === 'tool');
    return createSseResponse((writer) => produceMockStream(writer, alreadyApplied));
  }),
];
