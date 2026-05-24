// API contract — GET /onboarding/progress
// Devuelve el estado actual del wizard del usuario. Soporta el shape canónico
// del backend (`onboardingType`, `currentStep`, ...) y la variante legacy
// (`onboarding_type`, `current_step`, ...) vía discriminated union + transform.
//
// Migrado de `lib/api/contracts/onboarding.contract.ts` en TV-527.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

import { OnboardingStepSchema, stepToNumber } from './_shared';

const OnboardingProgressBackendSchema = z.object({
  onboardingType: z.string(),
  currentStep: z.number().int(),
  totalSteps: z.number().int(),
  isCompleted: z.boolean(),
  isSkipped: z.boolean(),
  responses: z.record(z.string(), z.unknown()),
});

const OnboardingProgressLegacySchema = z
  .object({
    onboarding_type: z.string().optional(),
    current_step: z.union([OnboardingStepSchema, z.number().int()]).optional(),
    total_steps: z.number().int().optional(),
    is_completed: z.boolean().optional(),
    is_skipped: z.boolean().optional(),
    skipped_at: z.string().datetime().nullable().optional(),
    completed_at: z.string().datetime().nullable().optional(),
    responses: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const OnboardingProgressResponseSchema = z
  .union([OnboardingProgressBackendSchema, OnboardingProgressLegacySchema])
  .transform((response) => ({
    onboardingType:
      'onboardingType' in response
        ? response.onboardingType
        : (response.onboarding_type ?? 'athlete'),
    currentStep:
      'currentStep' in response ? response.currentStep : stepToNumber(response.current_step),
    totalSteps: 'totalSteps' in response ? response.totalSteps : (response.total_steps ?? 6),
    isCompleted:
      'isCompleted' in response ? response.isCompleted : (response.is_completed ?? false),
    isSkipped: 'isSkipped' in response ? response.isSkipped : (response.is_skipped ?? false),
    responses: 'responses' in response ? response.responses : {},
  }));
export type OnboardingProgressResponse = z.infer<typeof OnboardingProgressResponseSchema>;

export async function getOnboardingProgress(): Promise<OnboardingProgressResponse> {
  const response = await apiClient.get('onboarding/progress').json();
  return OnboardingProgressResponseSchema.parse(response);
}
