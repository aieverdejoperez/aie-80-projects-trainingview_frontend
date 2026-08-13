// API contract — Integraciones (R050).
// Garmin / Strava / Apple Health / Google Fit / Polar / Wahoo.
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Conectado al backend real (/api/v1/integrations). Usa camelCase según el DTO del backend.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

export const IntegrationSchema = z
  .object({
    provider: z.enum(['garmin', 'strava', 'apple_health', 'google_fit', 'polar', 'wahoo']),
    connected: z.boolean(),
    available: z.boolean().default(true),
    connectedAt: z.string().datetime().nullable(),
    lastSyncAt: z.string().datetime().nullable(),
    scopes: z.array(z.string()),
  })
  .strict();
export type Integration = z.infer<typeof IntegrationSchema>;

export const IntegrationsListSchema = z
  .object({
    integrations: z.array(IntegrationSchema),
  })
  .strict();
export type IntegrationsList = z.infer<typeof IntegrationsListSchema>;

const OAuthStartResponseSchema = z
  .object({ url: z.string().min(1), state: z.string().min(1) })
  .strict();
export type OAuthStartResponse = z.infer<typeof OAuthStartResponseSchema>;

export async function listIntegrations(): Promise<IntegrationsList> {
  const response = await apiClient.get('api/v1/integrations').json();
  return IntegrationsListSchema.parse(response);
}

export async function disconnectIntegration(provider: string): Promise<Integration> {
  const response = await apiClient.delete(`api/v1/integrations/${provider}`).json();
  return IntegrationSchema.parse(response);
}

export async function startIntegrationOAuth(
  provider: string,
  redirectUri: string,
): Promise<OAuthStartResponse> {
  const response = await apiClient
    .get(`api/v1/integrations/${provider}/auth-url`, {
      searchParams: { redirectUri },
    })
    .json();
  return OAuthStartResponseSchema.parse(response);
}

export async function linkIntegration(
  provider: string,
  code: string,
  state: string,
  scope: string | null,
): Promise<Integration> {
  const response = await apiClient
    .post(`api/v1/integrations/${provider}/link`, {
      json: { code, state, scope },
    })
    .json();
  return IntegrationSchema.parse(response);
}
