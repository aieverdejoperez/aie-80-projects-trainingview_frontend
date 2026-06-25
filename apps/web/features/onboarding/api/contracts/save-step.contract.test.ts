// Tests de contrato — onboarding/save-step.contract.ts
//
// PUT /onboarding/step/{step} → OnboardingProgressView (mismo DTO que /progress).
// Response: golden contra save-step-success.json + strict. Request: la union
// discriminada por `step` (OnboardingStepPayloadSchema) — un payload válido de
// `perfil` pasa, uno con campos extra en `data` lanza por `.strict()` anidado.

import { describe, expect, it } from 'vitest';

import saveStepFixture from '../mocks/fixtures/save-step-success.json';
import { OnboardingStepPayloadSchema } from './_shared';
import { OnboardingSaveStepResponseSchema } from './save-step.contract';

const validPerfilPayload = {
  step: 'perfil' as const,
  data: {
    first_name: 'Martí',
    last_name: 'Verdejo',
    birthdate: '1990-05-14',
    gender: 'male' as const,
    country: 'ES',
  },
};

describe('onboarding · save-step.contract', () => {
  describe('OnboardingSaveStepResponseSchema (golden)', () => {
    it('parsea la fixture save-step-success.json sin lanzar', () => {
      expect(() => OnboardingSaveStepResponseSchema.parse(saveStepFixture)).not.toThrow();
    });

    it('rechaza un campo inesperado en la respuesta (`.strict()`)', () => {
      expect(() =>
        OnboardingSaveStepResponseSchema.parse({
          ...saveStepFixture,
          __extra: 1,
        }),
      ).toThrow();
    });
  });

  describe('OnboardingStepPayloadSchema (request)', () => {
    it('acepta un payload válido del paso `perfil`', () => {
      expect(() => OnboardingStepPayloadSchema.parse(validPerfilPayload)).not.toThrow();
    });

    it('rechaza un `step` desconocido (union discriminada)', () => {
      expect(() => OnboardingStepPayloadSchema.parse({ step: 'desconocido', data: {} })).toThrow();
    });

    it('rechaza un campo extra dentro de `data` (`.strict()` anidado)', () => {
      expect(() =>
        OnboardingStepPayloadSchema.parse({
          ...validPerfilPayload,
          data: { ...validPerfilPayload.data, __extra: 1 },
        }),
      ).toThrow();
    });
  });
});
