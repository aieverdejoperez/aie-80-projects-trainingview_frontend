// API contract FE-FIRST — POST /onboarding/integrations/oauth-start
// Inicia el flow OAuth de Garmin / Strava / Apple Health y devuelve la URL
// de redirect del provider. El cliente abre popup o redirige al usuario.
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
//
// ── Finding F3 (FE↔BE) ─────────────────────────────────────────────────────
//   El backend NO expone `POST /onboarding/integrations/oauth-start` (revisado en
//   OnboardingEndpoints.cs). Las integraciones (Garmin/Strava/Apple Health) aún no
//   tienen endpoint real → este contrato es FE-FIRST / mock-only. El paso preferencias
//   solo persiste la INTENCIÓN de integrar; el OAuth real se cableará después. Cuando
//   exista el endpoint, alinear el response al DTO real. Ticket: TV-705.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const IntegrationProviderSchema = z.enum(['garmin', 'strava', 'apple_health']);
export type IntegrationProvider = z.infer<typeof IntegrationProviderSchema>;

export const IntegrationOAuthStartRequestSchema = z
  .object({
    provider: IntegrationProviderSchema,
    return_to: z.string().min(1),
  })
  .strict();
export type IntegrationOAuthStartRequest = z.infer<typeof IntegrationOAuthStartRequestSchema>;

export const IntegrationOAuthStartResponseSchema = z
  .object({
    redirect_url: z.string().min(1),
    state: z.string().min(8),
  })
  .strict();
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
