// Tests de contrato — onboarding/get-progress.contract.ts
//
// GET /onboarding/progress → OnboardingProgressView. La fixture progress-empty.json
// es el estado inicial del wizard que sirve MSW. Golden + blindaje strict. No hay
// request schema (GET sin body).

import { describe, expect, it } from 'vitest';

import progressEmptyFixture from '../mocks/fixtures/progress-empty.json';
import { OnboardingProgressResponseSchema } from './get-progress.contract';

describe('onboarding · get-progress.contract', () => {
  describe('OnboardingProgressResponseSchema (golden)', () => {
    it('parsea la fixture progress-empty.json sin lanzar', () => {
      expect(() => OnboardingProgressResponseSchema.parse(progressEmptyFixture)).not.toThrow();
    });
  });

  describe('strict', () => {
    it('rechaza un campo inesperado (`.strict()`)', () => {
      expect(() =>
        OnboardingProgressResponseSchema.parse({
          ...progressEmptyFixture,
          __extra: 1,
        }),
      ).toThrow();
    });
  });
});
