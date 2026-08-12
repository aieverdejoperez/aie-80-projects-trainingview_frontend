// @vitest-environment node
//
// Prompt caching de Anthropic (gap #2 SIKU_SELF_IMPROVEMENT_STRATEGY.md). Guardas:
// (1) el troceado static/volatile es BYTE-IDÉNTICO a buildSystemPrompt → kb_version y
//     pattern_key (que se computan sobre el prompt base) NO cambian;
// (2) el prefijo estático lleva el KB (identity/notation) y el volátil el contexto del
//     atleta (userId/ruta) — el corte de caché está donde debe;
// (3) el adapter Anthropic marca SOLO el prefijo estático con cache_control ephemeral y
//     el volátil sin ella; con system string se mantiene el comportamiento de siempre;
// (4) el adapter OpenAI-compatible NO lleva cache_control: re-une las partes al string.

import type Anthropic from '@anthropic-ai/sdk';
import type { SikuContext, SikuSurface } from '@tv/siku';
import { buildSystemPrompt, buildSystemPromptParts, joinSystemParts } from '@tv/siku/prompt';
import { AnthropicProvider, OpenAiCompatibleProvider } from '@tv/siku/providers';
import type { ProviderStreamParams } from '@tv/siku/providers';
import { getToolsForSurface } from '@tv/siku/tools';
import type OpenAI from 'openai';
import { describe, expect, it } from 'vitest';

function ctx(overrides?: Partial<SikuContext>): SikuContext {
  return {
    surface: 'session_generator',
    userId: 'user-abc',
    sport: 'swimming',
    currentRoute: '/es/season/x/sessions',
    ...overrides,
  };
}

const CASES: Array<{
  surface: SikuSurface;
  context: SikuContext;
  memory?: string;
}> = [
  { surface: 'session_generator', context: ctx() },
  { surface: 'session_generator', context: ctx({ sport: 'running' }) },
  {
    surface: 'plan_mutator',
    context: ctx({ surface: 'plan_mutator', sport: 'running' }),
  },
  {
    surface: 'monitoring_reader',
    context: ctx({ surface: 'monitoring_reader' }),
  },
  {
    surface: 'session_generator',
    context: ctx(),
    memory: '## Memoria\n- prefiere crol',
  },
];

describe('buildSystemPromptParts — troceado byte-idéntico', () => {
  it('joinSystemParts(parts) === buildSystemPrompt para toda combinación', () => {
    for (const c of CASES) {
      const parts = buildSystemPromptParts(c.context, c.surface, c.memory);
      expect(joinSystemParts(parts)).toBe(buildSystemPrompt(c.context, c.surface, c.memory));
    }
  });

  it('el prefijo estático lleva el KB y NO el contexto del atleta; el volátil al revés', () => {
    const parts = buildSystemPromptParts(ctx(), 'session_generator');
    // El userId/ruta (per-request) va en el volátil, jamás en el prefijo cacheable.
    expect(parts.staticPrefix).not.toContain('user-abc');
    expect(parts.volatile).toContain('user-abc');
    expect(parts.volatile).toContain('Contexto actual del atleta');
    // El prefijo estático es no vacío (identity + notation siempre presentes).
    expect(parts.staticPrefix.length).toBeGreaterThan(0);
  });

  it('la memoria F4 va en el bloque volátil (per-usuario), nunca en el cacheable', () => {
    const parts = buildSystemPromptParts(ctx(), 'session_generator', '## Memoria\n- lesión hombro');
    expect(parts.staticPrefix).not.toContain('lesión hombro');
    expect(parts.volatile).toContain('lesión hombro');
  });
});

// ─── Adapters ──────────────────────────────────────────────────────────────────────

function captureAnthropic(): {
  client: Anthropic;
  requests: Array<Record<string, unknown>>;
} {
  const requests: Array<Record<string, unknown>> = [];
  const client = {
    messages: {
      stream: (params: Record<string, unknown>) => {
        requests.push(params);
        return { on: () => {}, finalMessage: async () => anthropicEnd() };
      },
    },
  } as unknown as Anthropic;
  return { client, requests };
}

function anthropicEnd(): Anthropic.Message {
  return {
    id: 'm',
    type: 'message',
    role: 'assistant',
    model: 'mock',
    content: [{ type: 'text', text: 'ok' }],
    stop_reason: 'end_turn',
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 } as Anthropic.Usage,
  } as Anthropic.Message;
}

function baseParams(system: ProviderStreamParams['system']): ProviderStreamParams {
  return {
    model: 'test',
    maxTokens: 1024,
    system,
    messages: [{ role: 'user', content: 'hola' }],
    tools: getToolsForSurface('session_generator'),
    signal: new AbortController().signal,
    onTextDelta: () => {},
  };
}

describe('AnthropicProvider — prompt caching', () => {
  it('con system troceado: cache_control ephemeral SOLO en el prefijo estático', async () => {
    const parts = buildSystemPromptParts(ctx(), 'session_generator');
    const { client, requests } = captureAnthropic();
    await new AnthropicProvider(client).streamTurn(baseParams(parts));

    const sys = requests[0]?.system as Array<Record<string, unknown>>;
    expect(Array.isArray(sys)).toBe(true);
    expect(sys).toHaveLength(2);
    expect(sys[0]).toMatchObject({
      type: 'text',
      cache_control: { type: 'ephemeral' },
    });
    expect(sys[0]?.text).toBe(parts.staticPrefix);
    // El bloque volátil va SIN cache_control.
    expect(sys[1]).toMatchObject({ type: 'text', text: parts.volatile });
    expect(sys[1]).not.toHaveProperty('cache_control');
  });

  it('con system string: se pasa tal cual (sin caché, comportamiento de siempre)', async () => {
    const { client, requests } = captureAnthropic();
    await new AnthropicProvider(client).streamTurn(baseParams('system plano'));
    expect(requests[0]?.system).toBe('system plano');
  });
});

describe('OpenAiCompatibleProvider — sin cache_control', () => {
  function captureOpenAi(): {
    client: OpenAI;
    requests: Array<Record<string, unknown>>;
  } {
    const requests: Array<Record<string, unknown>> = [];
    const client = {
      chat: {
        completions: {
          create: async (params: Record<string, unknown>) => {
            requests.push(params);
            return (async function* () {
              yield {
                choices: [{ delta: { content: 'ok' }, finish_reason: 'stop' }],
              };
            })();
          },
        },
      },
    } as unknown as OpenAI;
    return { client, requests };
  }

  it('re-une las partes al string en el mensaje system (idéntico a buildSystemPrompt)', async () => {
    const parts = buildSystemPromptParts(ctx(), 'session_generator');
    const { client, requests } = captureOpenAi();
    await new OpenAiCompatibleProvider(client).streamTurn(baseParams(parts));

    const messages = requests[0]?.messages as Array<{
      role: string;
      content: string;
    }>;
    expect(messages[0]?.role).toBe('system');
    expect(messages[0]?.content).toBe(joinSystemParts(parts));
    // El string no lleva estructura de caché (es texto plano).
    expect(typeof messages[0]?.content).toBe('string');
  });
});
