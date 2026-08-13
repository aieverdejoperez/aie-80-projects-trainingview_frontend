// @vitest-environment node
//
// Router v2 cableado en el agentic loop (F2, SIKU_LEARNING_SPEC.md §6.1): con el
// cliente Anthropic MOCKEADO se fuerza a un T1 a fallar y se comprueba que:
// - 2 fallos del mismo tipo (tool-JSON inválido o validador en rojo) → escalado T1→T2
//   y la ronda se rehace con el modelo del tier superior (la conversación se conserva).
// - 1 solo fallo NO escala (autocorrección en el mismo tier).
// - `escalated` viaja en el SSE `metadata` y en el SikuTurnSummary (→ siku_turns).
// - el contador del tipo escalado se resetea: el tier nuevo tiene sus propios 2 intentos.

import type Anthropic from '@anthropic-ai/sdk';
import type { SikuContext } from '@tv/siku/schemas';
import { runSikuLoop } from '@tv/siku/streaming';
import type { SSEWriter } from '@tv/siku/streaming';
import type { SSEEvent, SikuTurnSummary } from '@tv/siku/types';
import { describe, expect, it } from 'vitest';

const T1_MODEL = 'claude-haiku-4-5-20251001';
const T2_MODEL = 'claude-sonnet-5';

const context: SikuContext = {
  surface: 'session_generator',
  userId: 'user-1',
  sport: 'swimming',
  currentRoute: '/es/planning/sessions',
};

// Input Zod-inválido para session.generate (blocks debe ser array) → malformed_tool_input.
const MALFORMED_INPUT = { blocks: 'esto-no-es-un-array', sport: 'swimming' };

// Input válido pero con la incompatibilidad sembrada PB × Mariposa → validador en ROJO.
const RED_INPUT = {
  sport: 'swimming',
  blocks: [
    {
      id: 'b1',
      kind: 'mainset',
      label: 'Serie',
      nodes: [
        {
          id: 'n1',
          level: 1,
          kind: 'exercise',
          volume: '100m',
          style: 'Mariposa',
          material: ['PB'],
        },
      ],
    },
  ],
};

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

let toolUseSeq = 0;

function toolUseMessage(input: unknown): Anthropic.Message {
  return {
    id: `msg_${++toolUseSeq}`,
    type: 'message',
    role: 'assistant',
    model: 'mock',
    content: [
      {
        type: 'tool_use',
        id: `tu_${toolUseSeq}`,
        name: 'session.generate',
        input,
      },
    ] as Anthropic.ContentBlock[],
    stop_reason: 'tool_use',
    stop_sequence: null,
    usage: { input_tokens: 100, output_tokens: 50 } as Anthropic.Usage,
  } as Anthropic.Message;
}

function textMessage(text: string): Anthropic.Message {
  return {
    id: `msg_${++toolUseSeq}`,
    type: 'message',
    role: 'assistant',
    model: 'mock',
    content: [{ type: 'text', text }] as Anthropic.ContentBlock[],
    stop_reason: 'end_turn',
    stop_sequence: null,
    usage: { input_tokens: 100, output_tokens: 50 } as Anthropic.Usage,
  } as Anthropic.Message;
}

/** Cliente Anthropic falso: devuelve mensajes de un guion y registra el modelo pedido. */
function mockAnthropic(script: Anthropic.Message[]): {
  anthropic: Anthropic;
  modelsUsed: string[];
} {
  const modelsUsed: string[] = [];
  let index = 0;
  const anthropic = {
    messages: {
      stream: (params: { model: string }) => {
        modelsUsed.push(params.model);
        const message = script[index++];
        if (!message) throw new Error('El guion del mock se quedó sin mensajes');
        return {
          on: () => {},
          finalMessage: async () => message,
        };
      },
    },
  } as unknown as Anthropic;
  return { anthropic, modelsUsed };
}

interface LoopRun {
  events: SSEEvent[];
  summary: SikuTurnSummary | null;
  modelsUsed: string[];
}

async function runLoop(script: Anthropic.Message[]): Promise<LoopRun> {
  const { anthropic, modelsUsed } = mockAnthropic(script);
  const events: SSEEvent[] = [];
  const writer = {
    send: (event: SSEEvent) => events.push(event),
  } as unknown as SSEWriter;
  let summary: SikuTurnSummary | null = null;

  await runSikuLoop({
    anthropic,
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

  return { events, summary, modelsUsed };
}

describe('agentic loop — escalado T1→T2 (Router v2 §6.1)', () => {
  it('2 tool inputs Zod-inválidos → escala a T2, rehace la ronda y completa', async () => {
    const run = await runLoop([
      toolUseMessage(MALFORMED_INPUT), // T1, fallo 1 → autocorrección en T1
      toolUseMessage(MALFORMED_INPUT), // T1, fallo 2 → decideFallback escala
      toolUseMessage(GREEN_INPUT), // T2: propuesta válida
      textMessage('Aquí tienes tu sesión.'), // T2: cierre del turno
    ]);

    expect(run.modelsUsed).toEqual([T1_MODEL, T1_MODEL, T2_MODEL, T2_MODEL]);
    expect(run.events.at(-1)).toEqual({ type: 'done' });

    // El summary persiste el tier INICIAL + escalated (métrica de salud de T1).
    expect(run.summary).toMatchObject({
      tier: 'T1',
      model: T2_MODEL,
      escalated: true,
      requestKind: 'generate',
    });
  });

  it('emite metadata.escalated=true SOLO tras escalar (aditivo para clientes viejos)', async () => {
    const run = await runLoop([
      toolUseMessage(MALFORMED_INPUT),
      toolUseMessage(MALFORMED_INPUT),
      toolUseMessage(GREEN_INPUT),
      textMessage('Listo.'),
    ]);

    const metadata = run.events.filter((e) => e.type === 'metadata');
    expect(metadata).toHaveLength(4);
    // Rondas 1-2 (T1, aún sin escalar): sin flag. Rondas 3-4 (ya escalado): flag true.
    expect(metadata[0]).not.toHaveProperty('escalated');
    expect(metadata[1]).not.toHaveProperty('escalated');
    expect(metadata[2]).toMatchObject({
      escalated: true,
      tier: 'T2',
      model: T2_MODEL,
    });
    expect(metadata[3]).toMatchObject({ escalated: true, tier: 'T2' });
  });

  it('2 propuestas con validador en ROJO (PB×Mariposa) → validator_red escala a T2', async () => {
    const run = await runLoop([
      toolUseMessage(RED_INPUT), // T1: generate ejecuta pero el validador da error
      toolUseMessage(RED_INPUT), // T1: reincide → escala
      toolUseMessage(GREEN_INPUT), // T2: propuesta en verde
      textMessage('Corregido y listo.'),
    ]);

    expect(run.modelsUsed).toEqual([T1_MODEL, T1_MODEL, T2_MODEL, T2_MODEL]);
    expect(run.summary).toMatchObject({
      tier: 'T1',
      model: T2_MODEL,
      escalated: true,
    });
  });

  it('1 solo fallo NO escala: el modelo se autocorrige en el mismo tier', async () => {
    const run = await runLoop([
      toolUseMessage(MALFORMED_INPUT), // fallo 1 → tool_result is_error, mismo tier
      toolUseMessage(GREEN_INPUT), // T1 se corrige solo
      textMessage('Sesión lista.'),
    ]);

    expect(run.modelsUsed).toEqual([T1_MODEL, T1_MODEL, T1_MODEL]);
    expect(run.summary).toMatchObject({
      tier: 'T1',
      model: T1_MODEL,
      escalated: false,
    });
    expect(run.events.filter((e) => e.type === 'metadata').at(-1)).not.toHaveProperty('escalated');
  });

  it('tras escalar, el contador se resetea: T2 tiene sus propios 2 intentos antes de T3', async () => {
    const run = await runLoop([
      toolUseMessage(MALFORMED_INPUT), // T1 fallo 1
      toolUseMessage(MALFORMED_INPUT), // T1 fallo 2 → T2
      toolUseMessage(MALFORMED_INPUT), // T2 fallo 1 → NO escala a T3 todavía
      toolUseMessage(GREEN_INPUT), // T2 se corrige
      textMessage('Hecho.'),
    ]);

    expect(run.modelsUsed).toEqual([T1_MODEL, T1_MODEL, T2_MODEL, T2_MODEL, T2_MODEL]);
    expect(run.summary).toMatchObject({
      tier: 'T1',
      model: T2_MODEL,
      escalated: true,
    });
  });
});
