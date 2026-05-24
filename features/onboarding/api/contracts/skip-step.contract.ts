// API contract — POST /onboarding/skip-step
// Skip individual de un paso opcional (NO permitido en `perfil`).
//
// Migrado de `lib/api/contracts/onboarding.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import { OnboardingStepSchema } from './_shared';

export const OnboardingSkipStepRequestSchema = z.object({
  step: z.enum(['deportes', 'nivel', 'objetivos', 'preferencias']),
});
export type OnboardingSkipStepRequest = z.infer<typeof OnboardingSkipStepRequestSchema>;

export const OnboardingSkipStepResponseSchema = z.object({
  skipped: z.literal(true),
  step: OnboardingStepSchema,
  next_step: OnboardingStepSchema.nullable(),
});
export type OnboardingSkipStepResponse = z.infer<typeof OnboardingSkipStepResponseSchema>;

export async function skipOnboardingStep(
  body: OnboardingSkipStepRequest,
): Promise<OnboardingSkipStepResponse> {
  const parsed = OnboardingSkipStepRequestSchema.parse(body);
  try {
    const response = await apiClient.post('onboarding/skip-step', { json: parsed }).json();
    return OnboardingSkipStepResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
