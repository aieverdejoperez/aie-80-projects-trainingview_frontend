// API contract — POST /onboarding/skip (skip total — wizard completo)
//
// Migrado de `lib/api/contracts/onboarding.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const OnboardingSkipResponseSchema = z.object({
  skipped: z.literal(true),
  reminder_card_expires_at: z.string().datetime(),
});
export type OnboardingSkipResponse = z.infer<typeof OnboardingSkipResponseSchema>;

export async function skipOnboarding(): Promise<OnboardingSkipResponse> {
  try {
    const response = await apiClient.post('onboarding/skip').json();
    return OnboardingSkipResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
