// @vitest-environment node
//
// Escalado CROSS-PROVIDER de Router v2 con el adapter multi-proveedor (Nivel 1 —
// SIKU_LEARNING_SPEC.md §6.3): con policy v2 + modelo abierto configurado, T1 se
// sirve con el proveedor OpenAI-compatible y el escalado (2 fallos del mismo tipo, o
// caída dura del proveedor abierto) cruza a Anthropic (T2). Y la contraparte crítica:
// SIN configuración (envs ausentes o policy v1) el camino es Anthropic puro, idéntico
// al de siempre — ni una llamada al proveedor abierto.

import type Anthropic from '@anthropic-ai/sdk';
import type { RoutingPolicyVersion } from '@tv/siku';
import {
  ProviderRequestError,
  type ProviderStreamParams,
  type ProviderTurn,
  type SikuModelProvider,
} from '@tv/siku/providers';
import type { SikuContext } from '@tv/siku/schemas';
import { runSikuLoop } from '@tv/siku/streaming';
import type { SSEWriter } from '@tv/siku/streaming';
import type { SSEEvent, SikuTurnSummary } from '@tv/siku/types';
import { describe, expect, it } from 'vitest';

const T1_MODEL = 'claude-haiku-4-5-20251001';
const T2_MODEL = 'claude-sonnet-5';
const OPEN_MODEL = 'llama-3.3-70b-versatile';

const context: SikuContext = {
  surface: 'session_generator',
  userId: 'user-1',
  sport: 'swimming',
  currentRoute: '/es/planning/sessions',
};

// Input Zod-inválido para session.generate (blocks debe ser array) → malformed_tool_input.
const MALFORMED_INPUT = { blocks: 'esto-no-es-un-array', sport: 'swimming' };

// Input válido y en verde (sin nodos conflictivos).
const GREEN_INPUT = {
  sport: 'swimming',
  blocks: [
    {
      id: 'b1',
      kind: 'warmup',
      label: 'Calentamiento',
      distance_m: 400,
      nodes: [{ id: 'n1', level: 1, kind: 'exercise', volume: '400m', zone: 'Z1' }],
    },
  ],
};

let seq = 0;

function toolUseTurn(input: unknown): ProviderTurn {
  const id = `call_${++seq}`;
  return {
    stopReason: 'tool_use',
    text: '',
    toolCalls: [{ id, name: 'session.generate', input }],
    assistantContent: [{ type: 'tool_use', id, name: 'session.generate', input }],
    usage: { inputTokens: 100, outputTokens: 50 },
  };
}

function textTurn(text: string): ProviderTurn {
  return {
    stopReason: 'end_turn',
    text,
    toolCalls: [],
    assistantContent: [{ type: 'text', text }],
    usage: { inputTokens: 100, outputTokens: 50 },
  };
}

/** Proveedor abierto de guion: registra el modelo pedido y devuelve/lanza en orden. */
function scriptedOpenProvider(script: Array<ProviderTurn | Error>): {
  provider: SikuModelProvider;
  modelsUsed: string[];
} {
  const modelsUsed: string[] = [];
  const queue = [...script];
  const provider: SikuModelProvider = {
    name: 'openai-compatible',
    async streamTurn(params: ProviderStreamParams): Promise<ProviderTurn> {
      modelsUsed.push(params.model);
      const next = queue.shift();
      if (!next) throw new Error('El guion del proveedor abierto se quedó sin turnos');
      if (next instanceof Error) throw next;
      return next;
    },
  };
  return { provider, modelsUsed };
}

/** Cliente Anthropic falso (mismo patrón que agentic-loop-escalation.test.ts). */
function mockAnthropic(script: Anthropic.Message[]): {
  anthropic: Anthropic;
  modelsUsed: string[];
} {
  const modelsUsed: string[] = [];
  let index = 0;
  const anthropic = {
    messages: {
      stream: (params: { model: string; messages: unknown[] }) => {
        modelsUsed.push(params.model);
        const message = script[index++];
        if (!message) throw new Error('El guion del mock Anthropic se quedó sin mensajes');
        return { on: () => {}, finalMessage: async () => message };
      },
    },
  } as unknown as Anthropic;
  return { anthropic, modelsUsed };
}

function anthropicToolUse(input: unknown): Anthropic.Message {
  const id = `tu_${++seq}`;
  return {
    id: `msg_${seq}`,
    type: 'message',
    role: 'assistant',
    model: 'mock',
    content: [
      { type: 'tool_use', id, name: 'session.generate', input },
    ] as Anthropic.ContentBlock[],
    stop_reason: 'tool_use',
    stop_sequence: null,
    usage: { input_tokens: 100, output_tokens: 50 } as Anthropic.Usage,
  } as Anthropic.Message;
}

function anthropicText(text: string): Anthropic.Message {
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

interface LoopRun {
  events: SSEEvent[];
  summary: SikuTurnSummary | null;
  anthropicModels: string[];
  openModels: string[];
}

async function runLoop(options: {
  anthropicScript: Anthropic.Message[];
  openScript?: Array<ProviderTurn | Error>;
  policyVersion?: RoutingPolicyVersion;
  withOpenModel?: boolean;
}): Promise<LoopRun> {
  const { anthropic, modelsUsed: anthropicModels } = mockAnthropic(options.anthropicScript);
  const { provider, modelsUsed: openModels } = scriptedOpenProvider(options.openScript ?? []);
  const events: SSEEvent[] = [];
  const writer = {
    send: (event: SSEEvent) => events.push(event),
  } as unknown as SSEWriter;
  let summary: SikuTurnSummary | null = null;

  await runSikuLoop({
    anthropic,
    openModel:
      options.withOpenModel === false
        ? undefined
        : { modelIds: { T1: OPEN_MODEL, T2: OPEN_MODEL }, provider },
    policyVersion: options.policyVersion ?? 2,
    systemPrompt: 'system prompt de prueba',
    context,
    messages: [{ role: 'user', content: 'hazme 8x50 z3' }],
    tier: 'T1',
    writer,
    signal: new AbortController().signal,
    onTurnComplete: (s) => {
      summary = s;
    },
  });

  return { events, summary, anthropicModels, openModels };
}

describe('agentic loop — adapter multi-proveedor (Nivel 1 §6.3)', () => {
  it('policy v2 + modelo abierto: T1 se sirve con el proveedor OpenAI-compatible', async () => {
    const run = await runLoop({
      openScript: [toolUseTurn(GREEN_INPUT), textTurn('Aquí tienes tu sesión.')],
      anthropicScript: [],
    });

    expect(run.openModels).toEqual([OPEN_MODEL, OPEN_MODEL]);
    expect(run.anthropicModels).toEqual([]);
    expect(run.events.at(-1)).toEqual({ type: 'done' });
    // siku_turns.model registra el modelo REAL usado (proveedor deducible del id).
    expect(run.summary).toMatchObject({
      tier: 'T1',
      model: OPEN_MODEL,
      escalated: false,
    });
    const metadata = run.events.filter((e) => e.type === 'metadata');
    expect(metadata[0]).toMatchObject({ model: OPEN_MODEL, tier: 'T1' });
  });

  it('2 tool inputs Zod-inválidos del modelo abierto → escala CRUZANDO a Anthropic T2', async () => {
    const run = await runLoop({
      openScript: [toolUseTurn(MALFORMED_INPUT), toolUseTurn(MALFORMED_INPUT)],
      anthropicScript: [anthropicToolUse(GREEN_INPUT), anthropicText('Corregido y listo.')],
    });

    expect(run.openModels).toEqual([OPEN_MODEL, OPEN_MODEL]);
    expect(run.anthropicModels).toEqual([T2_MODEL, T2_MODEL]);
    expect(run.events.at(-1)).toEqual({ type: 'done' });
    expect(run.summary).toMatchObject({
      tier: 'T1',
      model: T2_MODEL,
      escalated: true,
    });
    // metadata.escalated solo aparece tras el cruce (cambio aditivo intacto).
    const metadata = run.events.filter((e) => e.type === 'metadata');
    expect(metadata[0]).not.toHaveProperty('escalated');
    expect(metadata.at(-1)).toMatchObject({
      escalated: true,
      tier: 'T2',
      model: T2_MODEL,
    });
  });

  it('caída dura del proveedor abierto (overloaded) → escala a Anthropic en vez de matar el turno', async () => {
    const run = await runLoop({
      openScript: [new ProviderRequestError('overloaded', 'Groq 503')],
      anthropicScript: [anthropicToolUse(GREEN_INPUT), anthropicText('Hecho desde Anthropic.')],
    });

    expect(run.openModels).toEqual([OPEN_MODEL]);
    expect(run.anthropicModels).toEqual([T2_MODEL, T2_MODEL]);
    expect(run.events.some((e) => e.type === 'error')).toBe(false);
    expect(run.events.at(-1)).toEqual({ type: 'done' });
    expect(run.summary).toMatchObject({
      tier: 'T1',
      model: T2_MODEL,
      escalated: true,
    });
  });

  it('error no tipado del proveedor abierto (vLLM caído) → también escala, no INTERNAL', async () => {
    const run = await runLoop({
      openScript: [new Error('fetch failed: ECONNREFUSED')],
      anthropicScript: [anthropicText('Respondo yo.')],
    });

    expect(run.anthropicModels).toEqual([T2_MODEL]);
    expect(run.events.some((e) => e.type === 'error')).toBe(false);
    expect(run.events.at(-1)).toEqual({ type: 'done' });
  });

  it('config APAGADA (sin envs → sin openModel): camino Anthropic puro intacto', async () => {
    const run = await runLoop({
      withOpenModel: false,
      policyVersion: 2, // aun con policy v2: sin modelo abierto no hay a qué resolver
      anthropicScript: [anthropicText('Sesión lista.')],
    });

    expect(run.openModels).toEqual([]);
    expect(run.anthropicModels).toEqual([T1_MODEL]);
    expect(run.summary).toMatchObject({
      tier: 'T1',
      model: T1_MODEL,
      escalated: false,
    });
  });

  it('policy v1 (default) ignora el modelo abierto aunque las envs estén configuradas', async () => {
    const run = await runLoop({
      policyVersion: 1,
      openScript: [],
      anthropicScript: [anthropicText('Sesión lista.')],
    });

    expect(run.openModels).toEqual([]);
    expect(run.anthropicModels).toEqual([T1_MODEL]);
    expect(run.summary).toMatchObject({
      tier: 'T1',
      model: T1_MODEL,
      escalated: false,
    });
  });
});
