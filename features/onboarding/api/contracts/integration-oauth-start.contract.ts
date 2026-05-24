// API contract — POST /onboarding/integrations/oauth-start
// Inicia el flow OAuth de Garmin / Strava / Apple Health y devuelve la URL
// de redirect del provider. El cliente abre popup o redirige al usuario.
//
// Migrado de `lib/api/contracts/onboarding.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const IntegrationProviderSchema = z.enum(['garmin', 'strava', 'apple_health']);
export type IntegrationProvider = z.infer<typeof IntegrationProviderSchema>;

export const IntegrationOAuthStartRequestSchema = z.object({
  provider: IntegrationProviderSchema,
  return_to: z.string().min(1),
});
export type IntegrationOAuthStartRequest = z.infer<typeof IntegrationOAuthStartRequestSchema>;

export const IntegrationOAuthStartResponseSchema = z.object({
  redirect_url: z.string().min(1),
  state: z.string().min(8),
});
export type IntegrationOAuthStartResponse = z.infer<typeof IntegrationOAuthStartResponseSchema>;

export async function startIntegrationOAuth(
  body: IntegrationOAuthStartRequest,
): Promise<IntegrationOAuthStartResponse> {
  const parsed = IntegrationOAuthStartRequestSchema.parse(body);
  try {
    const response = await apiClient
      .post('onboarding/integrations/oauth-start', { json: parsed })
      .json();
    return IntegrationOAuthStartResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
