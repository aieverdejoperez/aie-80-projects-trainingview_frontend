// @vitest-environment node
//
// Resolución tier → modelo con la policy versionada v1/v2 (Nivel 1 — §6.3):
// selectModel solo devuelve el modelo abierto con policy v2 + openModelId presente y
// SOLO para T1; cualquier otra combinación es la tabla Anthropic de siempre.

import { parseRoutingPolicyVersion, selectModel } from '@tv/siku';
import { describe, expect, it } from 'vitest';

const OPEN = {
  policyVersion: 2 as const,
  openModelIds: {
    T1: 'llama-3.3-70b-versatile',
    T2: 'llama-3.3-70b-versatile',
  },
};

describe('selectModel + policy v2 (modelo abierto)', () => {
  // [2026-08-18] Router migrado de Anthropic a Gemini como proveedor base (commits
  // 7a72df61/f243e93c, 2026-08-07/12) — estas 3 aserciones quedaron desalineadas con
  // router.ts (tabla MODELS) y con ProviderName (types.ts, ya no incluye 'anthropic').
  // El PRINCIPIO que verifican sigue vigente (T2/T3 nunca cambian de proveedor, es el
  // destino garantizado del escalado); solo cambia el literal.
  it('sin resolución (llamada legacy) → tabla Gemini idéntica a la actual', () => {
    expect(selectModel('T1', 'session_generator')).toEqual({
      model: 'gemini-3.5-flash',
      maxTokens: 4096,
      provider: 'gemini',
    });
    expect(selectModel('T2', 'session_generator').model).toBe('gemini-3.5-flash');
    expect(selectModel('T3', 'session_generator').model).toBe('gemini-3.5-flash');
  });

  it('policy v2 + openModelId → T1 al proveedor abierto con el maxTokens del tier', () => {
    expect(selectModel('T1', 'session_generator', OPEN)).toEqual({
      model: 'llama-3.3-70b-versatile',
      maxTokens: 4096,
      provider: 'openai-compatible',
    });
  });

  it('T2/T3 NUNCA cambian de proveedor (son el destino del escalado cross-provider)', () => {
    expect(selectModel('T2', 'session_generator', OPEN).provider).toBe('gemini');
    expect(selectModel('T3', 'session_generator', OPEN).provider).toBe('gemini');
  });

  it('policy v1 o sin openModelId → Gemini aunque lo demás esté presente', () => {
    expect(
      selectModel('T1', 'session_generator', {
        policyVersion: 1,
        openModelIds: { T1: 'x', T2: 'x' },
      }).provider,
    ).toBe('gemini');
    expect(
      selectModel('T1', 'session_generator', {
        policyVersion: 2,
        openModelIds: null,
      }).provider,
    ).toBe('gemini');
  });

  it('agentConfig fija modelo Y proveedor juntos — nunca cae a Gemini si se pidió otro', () => {
    expect(
      selectModel('T1', 'session_generator', {
        agentConfig: {
          primary: { model: 'meta/llama-3.1-70b-instruct', provider: 'nvidia' },
          fallbacks: [{ model: 'gemini-3.5-flash', provider: 'gemini' }],
          maxTokens: 4096,
        },
      }),
    ).toEqual({
      model: 'meta/llama-3.1-70b-instruct',
      maxTokens: 4096,
      provider: 'nvidia',
    });
  });
});

describe('parseRoutingPolicyVersion (env SIKU_ROUTING_POLICY)', () => {
  it("'v2' y '2' → 2; todo lo demás (incluido undefined) → 1", () => {
    expect(parseRoutingPolicyVersion('v2')).toBe(2);
    expect(parseRoutingPolicyVersion('2')).toBe(2);
    expect(parseRoutingPolicyVersion('v1')).toBe(1);
    expect(parseRoutingPolicyVersion('')).toBe(1);
    expect(parseRoutingPolicyVersion(undefined)).toBe(1);
    expect(parseRoutingPolicyVersion('garbage')).toBe(1);
  });
});
