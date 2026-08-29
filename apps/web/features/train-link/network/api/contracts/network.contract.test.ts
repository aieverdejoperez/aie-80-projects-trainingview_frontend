// Test de CONTRATO — train-link/network (descubrir coaches).
//
// Verifica golden parse del listado + parse de cada CoachCard + `.strict()`. LEAN.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/network.json';
import { CoachCardSchema, NetworkResponseSchema } from './network.contract';

describe('contrato train-link/network', () => {
  it('golden: el fixture parsea NetworkResponseSchema sin lanzar', () => {
    expect(() => NetworkResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada coach del fixture parsea CoachCardSchema', () => {
    const parsed = NetworkResponseSchema.parse(fixture);
    for (const coach of parsed.coaches) {
      expect(() => CoachCardSchema.parse(coach)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = NetworkResponseSchema.parse(fixture);
    expect(() => NetworkResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un coach lanza', () => {
    const coach = NetworkResponseSchema.parse(fixture).coaches[0];
    expect(() => CoachCardSchema.parse({ ...coach, __extra: 1 })).toThrow();
  });
});
