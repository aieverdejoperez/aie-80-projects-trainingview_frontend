// API contract — POST /onboarding/complete
// Marca el wizard como completado y devuelve los badges otorgados +
// el destino al que el cliente debe redirigir.
//
// Migrado de `lib/api/contracts/onboarding.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';
import { ROUTES } from '@/lib/routes/gen';

const OnboardingCompleteBackendSchema = z.object({
  onboardingType: z.string(),
  currentStep: z.number().int(),
  totalSteps: z.number().int(),
  isCompleted: z.boolean(),
  isSkipped: z.boolean(),
  responses: z.record(z.string(), z.unknown()),
});

const OnboardingCompleteLegacySchema = z
  .object({
    completed: z.literal(true),
    awarded_badges: z
      .array(
        z.object({
          code: z.enum(['welcome', 'profile_complete', 'ready_to_train']),
          points: z.number().int().positive(),
        }),
      )
      .optional(),
    redirect_to: z.string().min(1).optional(),
  })
  .passthrough();

export const OnboardingCompleteResponseSchema = z
  .union([OnboardingCompleteBackendSchema, OnboardingCompleteLegacySchema])
  .transform((response) => ({
    completed: 'completed' in response ? response.completed : response.isCompleted,
    awarded_badges: 'awarded_badges' in response ? (response.awarded_badges ?? []) : [],
    redirect_to:
      'redirect_to' in response ? (response.redirect_to ?? ROUTES.app.home()) : ROUTES.app.home(),
  }));
export type OnboardingCompleteResponse = z.infer<typeof OnboardingCompleteResponseSchema>;

export async function completeOnboarding(): Promise<OnboardingCompleteResponse> {
  try {
    const response = await apiClient.post('onboarding/complete').json();
    return OnboardingCompleteResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
