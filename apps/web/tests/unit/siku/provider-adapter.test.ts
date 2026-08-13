// @vitest-environment node
//
// Interfaz de proveedor del agentic loop (Nivel 1 — SIKU_LEARNING_SPEC.md §6.3) con
// AMBOS adapters mockeados a nivel de SDK:
// - AnthropicProvider: envuelve messages.stream + finalMessage sin cambiar nada
//   (deltas, tool calls, stop reasons, usage, bloques verbatim) y tipa los errores.
// - OpenAiCompatibleProvider: chat.completions streaming + function calling —
//   acumulación de tool_calls por index, nombres saneados `.` ↔ `__`, finish_reason
//   mapeado, usage de stream_options, JSON de arguments roto degradado (no lanza).

import Anthropic from '@anthropic-ai/sdk';
import {
  AnthropicProvider,
  OpenAiCompatibleProvider,
  ProviderRequestError,
  type ProviderStreamParams,
} from '@tv/siku/providers';
import { getToolsForSurface } from '@tv/siku/tools';
import type OpenAI from 'openai';
import { describe, expect, it } from 'vitest';

const TOOLS = getToolsForSurface('session_generator');

function baseParams(overrides?: Partial<ProviderStreamParams>): ProviderStreamParams {
  return {
    model: 'test-model',
    maxTokens: 4096,
    system: 'system de prueba',
    messages: [{ role: 'user', content: 'hazme 8x50 z3' }],
    tools: TOOLS,
    signal: new AbortController().signal,
    onTextDelta: () => {},
    ...overrides,
  };
}

// ─── AnthropicProvider ──────────────────────────────────────────────────────────────

function anthropicMessage(partial: Partial<Anthropic.Message>): Anthropic.Message {
  return {
    id: 'msg_1',
    type: 'message',
    role: 'assistant',
    model: 'mock',
    content: [],
    stop_reason: 'end_turn',
    stop_sequence: null,
    usage: { input_tokens: 11, output_tokens: 7 } as Anthropic.Usage,
    ...partial,
  } as Anthropic.Message;
}

/** Cliente Anthropic falso: guion de mensajes/errores + registro de params. */
function mockAnthropicClient(result: Anthropic.Message | Error): {
  client: Anthropic;
  requests: Array<Record<string, unknown>>;
} {
  const requests: Array<Record<string, unknown>> = [];
  const client = {
    messages: {
      stream: (params: Record<string, unknown>) => {
        requests.push(params);
        if (result instanceof Error) {
          return {
            on: () => {},
            finalMessage: async () => {
              throw result;
            },
          };
        }
        let textListener: ((delta: string) => void) | undefined;
        return {
          on: (event: string, cb: (delta: string) => void) => {
            if (event === 'text') textListener = cb;
          },
          finalMessage: async () => {
            for (const block of result.content) {
              if (block.type === 'text') textListener?.(block.text);
            }
            return result;
          },
        };
      },
    },
  } as unknown as Anthropic;
  return { client, requests };
}

/** APIError real por prototipo (el ctor cambia entre versiones del SDK). */
function anthropicApiError(status: number): Error {
  return Object.assign(Object.create(Anthropic.APIError.prototype) as Error, {
    status,
    message: `HTTP ${status}`,
  });
}

describe('AnthropicProvider (adapter §6.3 — envoltorio bit-a-bit del camino actual)', () => {
  it('mapea finalMessage a ProviderTurn: texto, tool calls, usage y bloques VERBATIM', async () => {
    const message = anthropicMessage({
      content: [
        { type: 'text', text: 'Voy a generar la sesión.' },
        {
          type: 'tool_use',
          id: 'tu_1',
          name: 'session.generate',
          input: { sport: 'swimming' },
        },
      ] as Anthropic.ContentBlock[],
      stop_reason: 'tool_use',
    });
    const { client, requests } = mockAnthropicClient(message);
    const deltas: string[] = [];
    const provider = new AnthropicProvider(client);

    const turn = await provider.streamTurn(
      baseParams({ onTextDelta: (delta) => deltas.push(delta) }),
    );

    expect(turn.stopReason).toBe('tool_use');
    expect(turn.text).toBe('Voy a generar la sesión.');
    expect(deltas).toEqual(['Voy a generar la sesión.']);
    expect(turn.toolCalls).toEqual([
      { id: 'tu_1', name: 'session.generate', input: { sport: 'swimming' } },
    ]);
    expect(turn.usage).toEqual({ inputTokens: 11, outputTokens: 7 });
    // Bloques del finalMessage tal cual (misma referencia — cero transformación).
    expect(turn.assistantContent).toBe(message.content);

    // La request al SDK es la de siempre: model/max_tokens/system/messages/tools
    // (nombres SIN sanear — Anthropic acepta puntos) y sin sampling params.
    const request = requests[0] as Record<string, unknown>;
    expect(request).toMatchObject({
      model: 'test-model',
      max_tokens: 4096,
      system: 'system de prueba',
    });
    const toolNames = (request.tools as Array<{ name: string }>).map((t) => t.name);
    expect(toolNames).toContain('session.generate');
    expect(request).not.toHaveProperty('temperature');
  });

  it('mapea stop_reason: max_tokens → max_tokens; end_turn/stop_sequence → end_turn', async () => {
    for (const [native, expected] of [
      ['max_tokens', 'max_tokens'],
      ['end_turn', 'end_turn'],
      ['stop_sequence', 'end_turn'],
    ] as const) {
      const { client } = mockAnthropicClient(
        anthropicMessage({
          stop_reason: native,
          content: [{ type: 'text', text: 'x' }] as Anthropic.ContentBlock[],
        }),
      );
      const turn = await new AnthropicProvider(client).streamTurn(baseParams());
      expect(turn.stopReason).toBe(expected);
    }
  });

  it('tipa los errores: 429 → rate_limit, 529/503 → overloaded, resto → other (cause intacto)', async () => {
    const cases: Array<[Error, string]> = [
      [anthropicApiError(429), 'rate_limit'],
      [anthropicApiError(529), 'overloaded'],
      [anthropicApiError(503), 'overloaded'],
      [anthropicApiError(500), 'other'],
      [new Error('ECONNRESET'), 'other'],
    ];
    for (const [raw, kind] of cases) {
      const { client } = mockAnthropicClient(raw);
      const err = await new AnthropicProvider(client)
        .streamTurn(baseParams())
        .then(() => null)
        .catch((e: unknown) => e);
      expect(err).toBeInstanceOf(ProviderRequestError);
      expect((err as ProviderRequestError).kind).toBe(kind);
      expect((err as ProviderRequestError).cause).toBe(raw);
    }
  });
});

// ─── OpenAiCompatibleProvider ───────────────────────────────────────────────────────

type Chunk = Record<string, unknown>;

/** Cliente OpenAI falso: guion de chunks (o error) + registro de params. */
function mockOpenAiClient(result: Chunk[] | Error): {
  client: OpenAI;
  requests: Array<Record<string, unknown>>;
} {
  const requests: Array<Record<string, unknown>> = [];
  const client = {
    chat: {
      completions: {
        create: async (params: Record<string, unknown>) => {
          requests.push(params);
          if (result instanceof Error) throw result;
          return (async function* () {
            yield* result;
          })();
        },
      },
    },
  } as unknown as OpenAI;
  return { client, requests };
}

describe('OpenAiCompatibleProvider (adapter §6.3 — chat.completions streaming)', () => {
  it('acumula deltas de texto y tool_calls troceados por index, y desanea los nombres', async () => {
    const { client, requests } = mockOpenAiClient([
      { choices: [{ delta: { content: 'Voy a ' } }] },
      { choices: [{ delta: { content: 'generarla.' } }] },
      {
        choices: [
          {
            delta: {
              tool_calls: [
                {
                  index: 0,
                  id: 'call_abc',
                  function: {
                    name: 'session__generate',
                    arguments: '{"sport":"swi',
                  },
                },
              ],
            },
          },
        ],
      },
      {
        choices: [
          {
            delta: {
              tool_calls: [{ index: 0, function: { arguments: 'mming","blocks":[]}' } }],
            },
            finish_reason: 'tool_calls',
          },
        ],
      },
      { choices: [], usage: { prompt_tokens: 42, completion_tokens: 17 } },
    ]);
    const deltas: string[] = [];
    const provider = new OpenAiCompatibleProvider(client);

    const turn = await provider.streamTurn(
      baseParams({
        model: 'llama-3.3-70b',
        onTextDelta: (d) => deltas.push(d),
      }),
    );

    expect(deltas).toEqual(['Voy a ', 'generarla.']);
    expect(turn.text).toBe('Voy a generarla.');
    expect(turn.stopReason).toBe('tool_use');
    expect(turn.toolCalls).toEqual([
      {
        id: 'call_abc',
        name: 'session.generate',
        input: { sport: 'swimming', blocks: [] },
      },
    ]);
    expect(turn.usage).toEqual({ inputTokens: 42, outputTokens: 17 });
    // assistantContent reconstruido en shape neutro (text + tool_use).
    expect(turn.assistantContent).toEqual([
      { type: 'text', text: 'Voy a generarla.' },
      {
        type: 'tool_use',
        id: 'call_abc',
        name: 'session.generate',
        input: { sport: 'swimming', blocks: [] },
      },
    ]);

    // Request: streaming + usage + tools function-calling con nombres saneados.
    const request = requests[0] as Record<string, unknown>;
    expect(request).toMatchObject({
      model: 'llama-3.3-70b',
      max_tokens: 4096,
      stream: true,
      stream_options: { include_usage: true },
    });
    const fnNames = (request.tools as Array<{ function: { name: string } }>).map(
      (t) => t.function.name,
    );
    expect(fnNames).toContain('session__generate');
    expect(fnNames.every((n) => /^[a-zA-Z0-9_-]{1,64}$/.test(n))).toBe(true);
  });

  it('finish_reason length → max_tokens; stop sin tool calls → end_turn', async () => {
    const { client } = mockOpenAiClient([
      { choices: [{ delta: { content: 'trunc' }, finish_reason: 'length' }] },
    ]);
    const turn = await new OpenAiCompatibleProvider(client).streamTurn(baseParams());
    expect(turn.stopReason).toBe('max_tokens');

    const { client: client2 } = mockOpenAiClient([
      { choices: [{ delta: { content: 'fin' }, finish_reason: 'stop' }] },
    ]);
    const turn2 = await new OpenAiCompatibleProvider(client2).streamTurn(baseParams());
    expect(turn2.stopReason).toBe('end_turn');
  });

  it('arguments con JSON roto NO lanza: input crudo → lo rechaza el Zod del loop', async () => {
    const { client } = mockOpenAiClient([
      {
        choices: [
          {
            delta: {
              tool_calls: [
                {
                  index: 0,
                  id: 'call_1',
                  function: { name: 'session__generate', arguments: '{roto' },
                },
              ],
            },
            finish_reason: 'tool_calls',
          },
        ],
      },
    ]);
    const turn = await new OpenAiCompatibleProvider(client).streamTurn(baseParams());
    expect(turn.stopReason).toBe('tool_use');
    expect(turn.toolCalls[0]?.input).toBe('{roto');
  });

  it('tipa errores por status HTTP: 429 → rate_limit, 503 → overloaded, resto → other', async () => {
    const cases: Array<[Error, string]> = [
      [Object.assign(new Error('429'), { status: 429 }), 'rate_limit'],
      [Object.assign(new Error('503'), { status: 503 }), 'overloaded'],
      [Object.assign(new Error('500'), { status: 500 }), 'other'],
      [new Error('fetch failed: ECONNREFUSED'), 'other'], // vLLM apagado
    ];
    for (const [raw, kind] of cases) {
      const { client } = mockOpenAiClient(raw);
      const err = await new OpenAiCompatibleProvider(client)
        .streamTurn(baseParams())
        .then(() => null)
        .catch((e: unknown) => e);
      expect(err).toBeInstanceOf(ProviderRequestError);
      expect((err as ProviderRequestError).kind).toBe(kind);
      expect((err as ProviderRequestError).cause).toBe(raw);
    }
  });
});
