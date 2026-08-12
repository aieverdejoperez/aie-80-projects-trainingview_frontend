// @vitest-environment node
//
// LLM06 (OWASP LLM Top 10) — enforcement server-side de la allow-list de tools
// (SIKU_SPEC.md §12.5.1): runServerTool valida el nombre contra el registro de la
// surface ANTES de ejecutar (fail-closed). Nunca se confía en que el LLM solo
// llame tools válidos para su superficie. Este test cubre el camino que la
// auditoría 2026-07-03 detectó sin cobertura dedicada:
// - un tool_use con nombre fuera de la allow-list NO se ejecuta;
// - vuelve al modelo como tool_result con is_error (el turno se autocorrige, no muere);
// - un tool de datos de atleta (athlete.*) sin SIKU_APPAPI_BASE_URL configurada
//   tampoco está en la allow-list (registro condicional) y se rechaza igual.

import type Anthropic from '@anthropic-ai/sdk';
import type { SikuContext } from '@tv/siku/schemas';
import { runSikuLoop } from '@tv/siku/streaming';
import type { SSEWriter } from '@tv/siku/streaming';
import type { SSEEvent } from '@tv/siku/types';
import { describe, expect, it } from 'vitest';

const context: SikuContext = {
  surface: 'session_generator',
  userId: 'user-1',
  sport: 'swimming',
  currentRoute: '/es/planning/sessions',
};

let seq = 0;

function toolUseMessage(name: string, input: unknown): Anthropic.Message {
  return {
    id: `msg_${++seq}`,
    type: 'message',
    role: 'assistant',
    model: 'mock',
    content: [{ type: 'tool_use', id: `tu_${seq}`, name, input }] as Anthropic.ContentBlock[],
    stop_reason: 'tool_use',
    stop_sequence: null,
    usage: { input_tokens: 100, output_tokens: 50 } as Anthropic.Usage,
  } as Anthropic.Message;
}

function textMessage(text: string): Anthropic.Message {
  return {
    id: `msg_${++seq}`,
    type: 'message',
    role: 'assistant',
    model: 'mock',
    content: [{ type: 'text', text }] as Anthropic.ContentBlock[],
    stop_reason: 'end_turn',
    stop_sequence: null,
    usage: { input_tokens: 100, output_tokens: 50 } as Anthropic.Usage,
  } as Anthropic.Message;
}

interface CapturedCall {
  model: string;
  tools: Array<{ name: string }>;
  messages: Anthropic.MessageParam[];
}

/** Cliente falso que además captura los params (tools ofrecidos + historial). */
function mockAnthropic(script: Anthropic.Message[]): {
  anthropic: Anthropic;
  calls: CapturedCall[];
} {
  const calls: CapturedCall[] = [];
  let index = 0;
  const anthropic = {
    messages: {
      stream: (params: CapturedCall) => {
        calls.push(params);
        const message = script[index++];
        if (!message) throw new Error('El guion del mock se quedó sin mensajes');
        return {
          on: () => {},
          finalMessage: async () => message,
        };
      },
    },
  } as unknown as Anthropic;
  return { anthropic, calls };
}

async function runLoop(script: Anthropic.Message[]) {
  const { anthropic, calls } = mockAnthropic(script);
  const events: SSEEvent[] = [];
  const writer = {
    send: (event: SSEEvent) => events.push(event),
  } as unknown as SSEWriter;

  await runSikuLoop({
    anthropic,
    systemPrompt: 'system prompt de prueba',
    context,
    messages: [{ role: 'user', content: 'hazme 8x50 z3' }],
    tier: 'T1',
    writer,
    signal: new AbortController().signal,
  });

  return { events, calls };
}

/** Extrae los tool_result que el loop devolvió al modelo en la llamada N. */
function toolResultsOfCall(
  call: CapturedCall | undefined,
): Array<{ is_error?: boolean; content: string }> {
  if (!call) return [];
  return call.messages
    .flatMap((m) => (Array.isArray(m.content) ? m.content : []))
    .filter(
      (block): block is Anthropic.ToolResultBlockParam =>
        (block as { type?: string }).type === 'tool_result',
    )
    .map((block) => ({
      is_error: block.is_error,
      content: String(block.content),
    }));
}

describe('agentic loop — allow-list de tools por surface (LLM06 §12.5.1)', () => {
  it('un tool fuera de la surface NO se ejecuta: vuelve como tool_result is_error y el turno sigue', async () => {
    const run = await runLoop([
      toolUseMessage('planning.update_session', { sessionId: 's1' }), // no existe en session_generator
      textMessage('No puedo tocar el plan desde aquí.'),
    ]);

    // El loop completó sin morir.
    expect(run.events.at(-1)).toEqual({ type: 'done' });

    // La 2ª llamada al modelo lleva el rechazo como tool_result de error, no una ejecución.
    const results = toolResultsOfCall(run.calls[1]);
    expect(results).toHaveLength(1);
    expect(results[0]?.is_error).toBe(true);
    expect(results[0]?.content).toMatch(/planning\.update_session/);
  });

  it('la allow-list ofrecida al modelo sale de getToolsForSurface: nunca incluye tools de otra surface', async () => {
    const run = await runLoop([textMessage('Hola.')]);

    const offered = (run.calls[0]?.tools ?? []).map((t) => t.name);
    expect(offered).toContain('session.generate');
    expect(offered).toContain('platform.info');
    expect(offered).not.toContain('planning.update_session');
    // Sin appApi configurada, los tools de datos de atleta NO se ofrecen (registro condicional).
    expect(offered).not.toContain('athlete.get_profile');
  });

  it('athlete.* sin appApi configurada se rechaza fail-closed aunque el modelo lo invoque', async () => {
    const run = await runLoop([
      toolUseMessage('athlete.get_profile', {}),
      textMessage('Ahora mismo no tengo acceso a tu perfil.'),
    ]);

    expect(run.events.at(-1)).toEqual({ type: 'done' });
    const results = toolResultsOfCall(run.calls[1]);
    expect(results).toHaveLength(1);
    expect(results[0]?.is_error).toBe(true);
    expect(results[0]?.content).toMatch(/athlete\.get_profile/);
  });
});
