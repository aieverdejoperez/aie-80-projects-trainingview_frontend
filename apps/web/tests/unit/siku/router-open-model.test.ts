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
  // [2026-08-18] Nvidia es el proveedor BASE fijo de SIKU (router.ts MODELS) — decisión
  // de producto, no un default técnico cualquiera. El PRINCIPIO que este describe
  // verifica es que T2/T3 nunca cambian de proveedor (destino garantizado del
  // escalado); el literal esperado es el que router.ts define como tabla base.
  it('sin resolución (llamada legacy) → tabla Nvidia (proveedor base actual)', () => {
    expect(selectModel('T1', 'session_generator')).toEqual({
      model: 'openai/gpt-oss-20b',
      maxTokens: 4096,
      provider: 'nvidia',
    });
    expect(selectModel('T2', 'session_generator').model).toBe('openai/gpt-oss-120b');
    expect(selectModel('T3', 'session_generator').model).toBe(
      'nvidia/llama-3.1-nemotron-ultra-253b-v1',
    );
  });

  // [2026-08-18] Guard contra el fallo REAL que se coló en la primera versión de la tabla
  // Nvidia: dos de los tres modelos traían `Deprecation: 2026-08-26` de NVIDIA y habrían
  // muerto 8 días después. Este test no puede consultar la API (es unitario), pero sí
  // impide que vuelvan a colarse ESOS dos ids concretos ya conocidos como retirados.
  it('no usa modelos que NVIDIA ya marcó como deprecados', () => {
    const RETIRADOS_2026_08_26 = ['meta/llama-3.1-8b-instruct', 'meta/llama-3.3-70b-instruct'];
    for (const tier of ['T1', 'T2', 'T3'] as const) {
      expect(RETIRADOS_2026_08_26).not.toContain(selectModel(tier, 'session_generator').model);
    }
  });

  it('policy v2 + openModelId → T1 al proveedor abierto con el maxTokens del tier', () => {
    expect(selectModel('T1', 'session_generator', OPEN)).toEqual({
      model: 'llama-3.3-70b-versatile',
      maxTokens: 4096,
      provider: 'openai-compatible',
    });
  });

  it('T2/T3 NUNCA cambian de proveedor (son el destino del escalado cross-provider)', () => {
    expect(selectModel('T2', 'session_generator', OPEN).provider).toBe('nvidia');
    expect(selectModel('T3', 'session_generator', OPEN).provider).toBe('nvidia');
  });

  it('policy v1 o sin openModelId → Nvidia (base) aunque lo demás esté presente', () => {
    expect(
      selectModel('T1', 'session_generator', {
        policyVersion: 1,
        openModelIds: { T1: 'x', T2: 'x' },
      }).provider,
    ).toBe('nvidia');
    expect(
      selectModel('T1', 'session_generator', {
        policyVersion: 2,
        openModelIds: null,
      }).provider,
    ).toBe('nvidia');
  });

  it('agentConfig fija modelo Y proveedor juntos — nunca cae al proveedor base si se pidió otro', () => {
    // Primary deliberadamente puesto a un proveedor DISTINTO del base (nvidia): si
    // selectModel ignorase agentConfig y devolviera la tabla base, esta aserción
    // seguiría "acertando" por coincidencia y dejaría de detectar la regresión.
    expect(
      selectModel('T1', 'session_generator', {
        agentConfig: {
          primary: { model: 'gemini-3.5-flash', provider: 'gemini' },
          fallbacks: [{ model: 'meta/llama-3.1-70b-instruct', provider: 'nvidia' }],
          maxTokens: 4096,
        },
      }),
    ).toEqual({
      model: 'gemini-3.5-flash',
      maxTokens: 4096,
      provider: 'gemini',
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
