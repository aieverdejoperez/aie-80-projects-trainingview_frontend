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
  it('sin resolución (llamada legacy) → tabla Anthropic idéntica a la actual', () => {
    expect(selectModel('T1', 'session_generator')).toEqual({
      model: 'claude-haiku-4-5-20251001',
      maxTokens: 4096,
      provider: 'anthropic',
    });
    expect(selectModel('T2', 'session_generator').model).toBe('claude-sonnet-5');
    expect(selectModel('T3', 'session_generator').model).toBe('claude-opus-4-8');
  });

  it('policy v2 + openModelId → T1 al proveedor abierto con el maxTokens del tier', () => {
    expect(selectModel('T1', 'session_generator', OPEN)).toEqual({
      model: 'llama-3.3-70b-versatile',
      maxTokens: 4096,
      provider: 'openai-compatible',
    });
  });

  it('T2/T3 NUNCA cambian de proveedor (son el destino del escalado cross-provider)', () => {
    expect(selectModel('T2', 'session_generator', OPEN).provider).toBe('anthropic');
    expect(selectModel('T3', 'session_generator', OPEN).provider).toBe('anthropic');
  });

  it('policy v1 o sin openModelId → Anthropic aunque lo demás esté presente', () => {
    expect(
      selectModel('T1', 'session_generator', {
        policyVersion: 1,
        openModelIds: { T1: 'x', T2: 'x' },
      }).provider,
    ).toBe('anthropic');
    expect(
      selectModel('T1', 'session_generator', {
        policyVersion: 2,
        openModelIds: null,
      }).provider,
    ).toBe('anthropic');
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
