// API contract — Integraciones (R050).
// Garmin / Strava / Apple Health / Google Fit / Polar / Wahoo.
//
// Migrado de `lib/api/contracts/account.contract.ts` en TV-527.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

export const IntegrationSchema = z.object({
  provider: z.enum(['garmin', 'strava', 'apple_health', 'google_fit', 'polar', 'wahoo']),
  connected: z.boolean(),
  connected_at: z.string().datetime().nullable(),
  last_sync_at: z.string().datetime().nullable(),
  scopes: z.array(z.string()),
});
export type Integration = z.infer<typeof IntegrationSchema>;

export const IntegrationsListSchema = z.object({
  integrations: z.array(IntegrationSchema),
});
export type IntegrationsList = z.infer<typeof IntegrationsListSchema>;

export async function listIntegrations(): Promise<IntegrationsList> {
  const response = await apiClient.get('users/me/integrations').json();
  return IntegrationsListSchema.parse(response);
}

export async function disconnectIntegration(provider: string): Promise<{ ok: true }> {
  return (await apiClient.delete(`users/me/integrations/${provider}`).json()) as { ok: true };
}

export async function startIntegrationOAuth(
  provider: string,
): Promise<{ redirect_url: string; state: string }> {
  return (await apiClient
    .post('users/me/integrations/oauth-start', { json: { provider } })
    .json()) as { redirect_url: string; state: string };
}
