// API contract — PUT /onboarding/step/{n}
// Persiste el payload del paso actual del wizard. Acepta el shape canónico
// del backend y la variante legacy vía discriminated union + transform.
//
// Migrado de `lib/api/contracts/onboarding.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import {
  type OnboardingStepPayload,
  OnboardingStepPayloadSchema,
  OnboardingStepSchema,
  stepToNumber,
} from './_shared';

const OnboardingSaveStepBackendSchema = z.object({
  onboardingType: z.string(),
  currentStep: z.number().int(),
  totalSteps: z.number().int(),
  isCompleted: z.boolean(),
  isSkipped: z.boolean(),
  responses: z.record(z.string(), z.unknown()),
});

const OnboardingSaveStepLegacySchema = z
  .object({
    saved: z.literal(true).optional(),
    step: OnboardingStepSchema.optional(),
    next_step: OnboardingStepSchema.nullable().optional(),
    awarded_badges: z
      .array(
        z.object({
          code: z.enum(['welcome', 'profile_complete', 'ready_to_train']),
          points: z.number().int().positive(),
        }),
      )
      .optional(),
  })
  .passthrough();

export const OnboardingSaveStepResponseSchema = z
  .union([OnboardingSaveStepBackendSchema, OnboardingSaveStepLegacySchema])
  .transform((response) => ({
    onboardingType: 'onboardingType' in response ? response.onboardingType : 'athlete',
    currentStep: 'currentStep' in response ? response.currentStep : stepToNumber(response.step),
    totalSteps: 'totalSteps' in response ? response.totalSteps : 6,
    isCompleted: 'isCompleted' in response ? response.isCompleted : false,
    isSkipped: 'isSkipped' in response ? response.isSkipped : false,
    responses: 'responses' in response ? response.responses : {},
  }));
export type OnboardingSaveStepResponse = z.infer<typeof OnboardingSaveStepResponseSchema>;

export async function saveOnboardingStep(
  payload: OnboardingStepPayload,
): Promise<OnboardingSaveStepResponse> {
  const parsed = OnboardingStepPayloadSchema.parse(payload);
  try {
    const response = await apiClient
      .put(`onboarding/step/${parsed.step}`, { json: parsed.data })
      .json();
    return OnboardingSaveStepResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
