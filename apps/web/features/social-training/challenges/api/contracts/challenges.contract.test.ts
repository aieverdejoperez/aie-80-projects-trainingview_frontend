// Test de CONTRATO — social-training/challenges (retos + unirse).
//
// Verifica golden parse del listado + parse de cada TrainingChallenge + `.strict()`,
// y el response de mutación (join devuelve el reto con joined=true). LEAN.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/challenges.json';
import {
  ChallengeJoinResponseSchema,
  TrainingChallengeSchema,
  TrainingChallengesResponseSchema,
} from './challenges.contract';

describe('contrato social-training/challenges', () => {
  it('golden: el fixture parsea TrainingChallengesResponseSchema sin lanzar', () => {
    expect(() => TrainingChallengesResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada reto del fixture parsea TrainingChallengeSchema', () => {
    const parsed = TrainingChallengesResponseSchema.parse(fixture);
    for (const challenge of parsed.challenges) {
      expect(() => TrainingChallengeSchema.parse(challenge)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = TrainingChallengesResponseSchema.parse(fixture);
    expect(() => TrainingChallengesResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un reto lanza', () => {
    const challenge = TrainingChallengesResponseSchema.parse(fixture).challenges[0];
    expect(() => TrainingChallengeSchema.parse({ ...challenge, __extra: 1 })).toThrow();
  });

  it('mutación: el response de join parsea con el reto actualizado', () => {
    const challenge = TrainingChallengesResponseSchema.parse(fixture).challenges[0];
    expect(() =>
      ChallengeJoinResponseSchema.parse({
        challenge: { ...challenge, joined: true, progress: 0 },
      }),
    ).not.toThrow();
  });

  it('strict: una clave extra en el response de join lanza', () => {
    const challenge = TrainingChallengesResponseSchema.parse(fixture).challenges[0];
    expect(() => ChallengeJoinResponseSchema.parse({ challenge, __extra: 1 })).toThrow();
  });
});
