// @vitest-environment node
//
// Router v2 (F2, SIKU_LEARNING_SPEC.md §6) — parte pura:
// - decideFallback: matriz de escalado T1→T2→T3 por tipo de fallo (§6.1).
// - decideInitialTier: política versionada de tier inicial (§6.2, routing-policy.ts).
// El cableado real del escalado dentro del agentic loop se prueba aparte en
// agentic-loop-escalation.test.ts (con el cliente Anthropic mockeado).

import { ROUTING_POLICY_VERSION, decideFallback, decideInitialTier } from '@tv/siku';
import { describe, expect, it } from 'vitest';

describe('decideFallback (escalado §6.1)', () => {
  it('el 1er fallo de un tipo NO escala (autocorrección en el mismo tier)', () => {
    expect(decideFallback('T1', 'malformed_tool_input', 1)).toBeNull();
    expect(decideFallback('T1', 'validator_red', 1)).toBeNull();
    expect(decideFallback('T2', 'malformed_tool_input', 1)).toBeNull();
  });

  it('al 2º fallo del mismo tipo escala un tier: T1→T2 y T2→T3', () => {
    expect(decideFallback('T1', 'malformed_tool_input', 2)).toBe('T2');
    expect(decideFallback('T1', 'validator_red', 2)).toBe('T2');
    expect(decideFallback('T2', 'malformed_tool_input', 2)).toBe('T3');
    expect(decideFallback('T2', 'validator_red', 2)).toBe('T3');
  });

  it('T3 no tiene techo por encima: nunca escala', () => {
    expect(decideFallback('T3', 'malformed_tool_input', 5)).toBeNull();
    expect(decideFallback('T3', 'validator_red', 5)).toBeNull();
  });

  it('provider_error NUNCA escala (no es un problema de capacidad del modelo)', () => {
    expect(decideFallback('T1', 'provider_error', 2)).toBeNull();
    expect(decideFallback('T2', 'provider_error', 99)).toBeNull();
  });
});

describe('decideInitialTier (política §6.2)', () => {
  it('la política está versionada', () => {
    expect(ROUTING_POLICY_VERSION).toBeGreaterThanOrEqual(1);
  });

  it('S1: primer turno (generación fresca) → T2; turnos de refine → T1', () => {
    expect(decideInitialTier('session_generator', 1)).toBe('T2');
    expect(decideInitialTier('session_generator', 3)).toBe('T1');
    expect(decideInitialTier('session_generator', 7)).toBe('T1');
  });

  it('S4 (monitoring_reader, lectura/Q&A): T1 siempre', () => {
    expect(decideInitialTier('monitoring_reader', 1)).toBe('T1');
    expect(decideInitialTier('monitoring_reader', 5)).toBe('T1');
  });
});
