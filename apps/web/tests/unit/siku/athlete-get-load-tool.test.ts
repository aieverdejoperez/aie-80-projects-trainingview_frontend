// @vitest-environment node
//
// Tool athlete.get_load (SIKU_SPEC.md §9 ingesta) — lee la carga PROPIA de SIKU vía el
// lector inyectado (SikuDataToolContext), no proxya el AppApi. Se prueban el handler
// (poda + marcador honesto sin datos) y su registro en el loop por el canal sikuData.

import type Anthropic from '@anthropic-ai/sdk';
import type { AthleteLoad } from '@tv/siku/schemas';
import type { SikuContext } from '@tv/siku/schemas';
import { runSikuLoop } from '@tv/siku/streaming';
import type { SSEWriter } from '@tv/siku/streaming';
import { handleAthleteGetLoad } from '@tv/siku/tools';
import type { SSEEvent } from '@tv/siku/types';
import { describe, expect, it } from 'vitest';

const LOAD: AthleteLoad = {
  tsb: -13,
  ctl: 82,
  atl: 95,
  ramp_rate: 4,
  sessions_7d: 4,
  tss_7d: 420,
  last_session: {
    date: '2026-07-04',
    sport: 'swimming',
    tss: 85,
    duration_min: 45,
  },
};

describe('handleAthleteGetLoad', () => {
  it('devuelve la carga podada cuando el lector la trae', async () => {
    const out = await handleAthleteGetLoad({ getLoad: async () => LOAD });
    expect(out).toMatchObject({
      tsb: -13,
      ctl: 82,
      atl: 95,
      sessions_7d: 4,
      tss_7d: 420,
    });
    expect(out.last_session).toMatchObject({ sport: 'swimming', tss: 85 });
  });

  it('sin datos (lector devuelve null) → marcador honesto, jamás lanza', async () => {
    const out = await handleAthleteGetLoad({ getLoad: async () => null });
    expect(out).toEqual({
      available: false,
      note: 'sin datos de carga recientes para este atleta',
    });
  });

  it('poda los campos null (no gasta tokens en claves vacías)', async () => {
    const out = await handleAthleteGetLoad({
      getLoad: async () => ({ ...LOAD, ramp_rate: null, last_session: null }),
    });
    expect(out).not.toHaveProperty('ramp_rate');
    expect(out).not.toHaveProperty('last_session');
    expect(out).toHaveProperty('tsb', -13);
  });
});

// ─── Registro en el loop por el canal sikuData ──────────────────────────────

const context: SikuContext = {
  surface: 'session_generator',
  userId: 'u1',
  sport: 'swimming',
  currentRoute: '/es/planning/sessions',
};

let seq = 0;
function textMessage(text: string): Anthropic.Message {
  return {
    id: `m_${++seq}`,
    type: 'message',
    role: 'assistant',
    model: 'mock',
    content: [{ type: 'text', text }] as Anthropic.ContentBlock[],
    stop_reason: 'end_turn',
    stop_sequence: null,
    usage: { input_tokens: 10, output_tokens: 5 } as Anthropic.Usage,
  } as Anthropic.Message;
}

interface Captured {
  tools: Array<{ name: string }>;
}

function mockAnthropic(msg: Anthropic.Message): {
  anthropic: Anthropic;
  calls: Captured[];
} {
  const calls: Captured[] = [];
  const anthropic = {
    messages: {
      stream: (params: Captured) => {
        calls.push(params);
        return { on: () => {}, finalMessage: async () => msg };
      },
    },
  } as unknown as Anthropic;
  return { anthropic, calls };
}

async function offeredTools(sikuData?: {
  getLoad: () => Promise<AthleteLoad | null>;
}) {
  const { anthropic, calls } = mockAnthropic(textMessage('Hola.'));
  const events: SSEEvent[] = [];
  const writer = {
    send: (e: SSEEvent) => events.push(e),
  } as unknown as SSEWriter;
  await runSikuLoop({
    anthropic,
    systemPrompt: 'p',
    context,
    messages: [{ role: 'user', content: 'hola' }],
    tier: 'T1',
    writer,
    signal: new AbortController().signal,
    sikuData,
  });
  return (calls[0]?.tools ?? []).map((t) => t.name);
}

describe('athlete.get_load — registro condicional por sikuData', () => {
  it('SIN sikuData el tool NO se ofrece al modelo', async () => {
    const tools = await offeredTools(undefined);
    expect(tools).not.toContain('athlete.get_load');
    expect(tools).toContain('session.generate'); // el resto de la surface intacto
  });

  it('CON sikuData el tool se ofrece', async () => {
    const tools = await offeredTools({ getLoad: async () => LOAD });
    expect(tools).toContain('athlete.get_load');
  });
});
