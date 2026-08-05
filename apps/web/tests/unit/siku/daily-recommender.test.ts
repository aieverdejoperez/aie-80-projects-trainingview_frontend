// @vitest-environment node
//
// S2 Daily Recommender — lógica model-agnostic de packages/siku/src/daily
// (SIKU_SPEC.md §4.2 + fallback chain §5: 2 intentos T1 con tool-JSON inválido →
// escalado a T2). Providers falsos (cola de rondas) — cero red, cero SDK.

import {
  DAILY_RECOMMEND_TOOL,
  DailyGenerationError,
  buildDailySystemPrompt,
  buildDailyUserMessage,
  runDailyRecommendation,
} from '@tv/siku/daily';
import { ProviderRequestError } from '@tv/siku/providers';
import type { ProviderTurn, SikuModelProvider } from '@tv/siku/providers';
import { describe, expect, it } from 'vitest';

const VALID_INPUT = {
  message: 'Hoy toca rodaje suave en Z2.',
  basis: 'TSB -13 (fatiga moderada)',
  ctaApply: 'Añadir sesión Z2 de 45min',
  ctaWhy: 'Tu TSB está en -13, zona de fatiga moderada.',
};

function turnWith(input: unknown): ProviderTurn {
  return {
    stopReason: 'tool_use',
    text: '',
    toolCalls: input === null ? [] : [{ id: 'tc1', name: 'daily.recommend', input }],
    assistantContent: [],
    usage: { inputTokens: 100, outputTokens: 40 },
  };
}

/** Provider falso: devuelve las rondas encoladas en orden (o lanza si la ronda es Error). */
function fakeProvider(rounds: Array<ProviderTurn | Error>): SikuModelProvider & {
  calls: number;
} {
  let i = 0;
  const provider = {
    name: 'anthropic' as const,
    calls: 0,
    async streamTurn(): Promise<ProviderTurn> {
      provider.calls++;
      const round = rounds[i++];
      if (!round) throw new Error('fakeProvider: sin rondas encoladas');
      if (round instanceof Error) throw round;
      return round;
    },
  };
  return provider;
}

const ATHLETE = {
  profile: { sports: [{ sport: 'swimming', main: true }] },
  upcoming: null,
};

function slots(t1: SikuModelProvider, t2: SikuModelProvider) {
  return {
    t1: { provider: t1, model: 'haiku-test', maxTokens: 4096 },
    t2: { provider: t2, model: 'sonnet-test', maxTokens: 4096 },
    today: '2026-07-03',
    athlete: ATHLETE,
  };
}

describe('runDailyRecommendation — camino feliz', () => {
  it('devuelve la recomendación del primer intento T1 sin escalar', async () => {
    const t1 = fakeProvider([turnWith(VALID_INPUT)]);
    const t2 = fakeProvider([]);
    const result = await runDailyRecommendation(slots(t1, t2));

    expect(result.recommendation).toEqual(VALID_INPUT);
    expect(result.model).toBe('haiku-test');
    expect(result.escalated).toBe(false);
    expect(result.inputTokens).toBe(100);
    expect(result.outputTokens).toBe(40);
    expect(t1.calls).toBe(1);
    expect(t2.calls).toBe(0);
  });

  it('normaliza ctaApply OMITIDO a null (día de descanso, §4.2)', async () => {
    const { ctaApply: _omitted, ...withoutCta } = VALID_INPUT;
    const t1 = fakeProvider([turnWith(withoutCta)]);
    const result = await runDailyRecommendation(slots(t1, fakeProvider([])));
    expect(result.recommendation.ctaApply).toBeNull();
  });
});

describe('runDailyRecommendation — fallback chain §5', () => {
  it('2 intentos T1 inválidos → escala a T2 y acumula tokens de las 3 rondas', async () => {
    const t1 = fakeProvider([turnWith({ garbage: true }), turnWith(null)]);
    const t2 = fakeProvider([turnWith(VALID_INPUT)]);
    const result = await runDailyRecommendation(slots(t1, t2));

    expect(result.escalated).toBe(true);
    expect(result.model).toBe('sonnet-test');
    expect(result.inputTokens).toBe(300); // 3 rondas × 100
    expect(t1.calls).toBe(2);
    expect(t2.calls).toBe(1);
  });

  it('T1 ×2 y T2 inválidos → DailyGenerationError (el route lo mapea a 502)', async () => {
    const t1 = fakeProvider([turnWith(null), turnWith(null)]);
    const t2 = fakeProvider([turnWith({ message: 'sin el resto de campos' })]);
    await expect(runDailyRecommendation(slots(t1, t2))).rejects.toBeInstanceOf(
      DailyGenerationError,
    );
  });

  it('un error de PROVEEDOR no escala: se propaga tal cual (mismo criterio que decideFallback)', async () => {
    const t1 = fakeProvider([new ProviderRequestError('overloaded', 'Anthropic devolvió 529')]);
    const t2 = fakeProvider([turnWith(VALID_INPUT)]);
    const promise = runDailyRecommendation(slots(t1, t2));
    await expect(promise).rejects.toBeInstanceOf(ProviderRequestError);
    await expect(promise).rejects.toMatchObject({ kind: 'overloaded' });
    expect(t2.calls).toBe(0);
  });

  it('rechaza una recomendación que viola los límites del schema (message > 400 chars)', async () => {
    const tooLong = { ...VALID_INPUT, message: 'x'.repeat(401) };
    const t1 = fakeProvider([turnWith(tooLong), turnWith(tooLong)]);
    const t2 = fakeProvider([turnWith(VALID_INPUT)]);
    const result = await runDailyRecommendation(slots(t1, t2));
    expect(result.escalated).toBe(true); // los dos T1 inválidos por longitud → T2
  });
});

describe('prompt de S2', () => {
  it('el system prompt exige el tool daily.recommend y prohíbe consejo médico', () => {
    const prompt = buildDailySystemPrompt();
    expect(prompt).toContain('daily.recommend');
    expect(prompt).toContain('consejo médico');
  });

  it('el mensaje user es determinista por día e incluye el snapshot podado', () => {
    const msg = buildDailyUserMessage('2026-07-03', ATHLETE);
    expect(msg).toContain('2026-07-03');
    expect(msg).toContain('"sport": "swimming"');
    expect(buildDailyUserMessage('2026-07-03', ATHLETE)).toBe(msg);
  });

  it('daily.recommend es un tool server-side con los 3 campos obligatorios', () => {
    expect(DAILY_RECOMMEND_TOOL.executesOn).toBe('server');
    expect(DAILY_RECOMMEND_TOOL.inputSchema.required).toEqual(['message', 'basis', 'ctaWhy']);
  });
});
