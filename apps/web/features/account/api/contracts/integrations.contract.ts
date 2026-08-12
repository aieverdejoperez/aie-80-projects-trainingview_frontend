// API contract — Integraciones (R050).
// Garmin / Strava / Apple Health / Google Fit / Polar / Wahoo.
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Patrón de referencia: profile.contract.ts. `.strict()`, casing único, mock alineado.
//
// FE-first, transport-mock: GET/DELETE/oauth-start users/me/integrations NO existen en
// el backend (verificado read-only). El mock MSW + fixture SON la spec ejecutable.
// Casing snake_case (campos con underscore semántico).

import { z } from "zod";

import { apiClient } from "@/lib/api/client";

export const IntegrationSchema = z
	.object({
		provider: z.enum([
			"garmin",
			"strava",
			"apple_health",
			"google_fit",
			"polar",
			"wahoo",
		]),
		connected: z.boolean(),
		connected_at: z.string().datetime().nullable(),
		last_sync_at: z.string().datetime().nullable(),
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

const DisconnectResponseSchema = z.object({ ok: z.literal(true) }).strict();
const OAuthStartResponseSchema = z
	.object({ redirect_url: z.string().min(1), state: z.string().min(1) })
	.strict();
export type OAuthStartResponse = z.infer<typeof OAuthStartResponseSchema>;

export async function listIntegrations(): Promise<IntegrationsList> {
	const response = await apiClient.get("users/me/integrations").json();
	return IntegrationsListSchema.parse(response);
}

export async function disconnectIntegration(
	provider: string,
): Promise<z.infer<typeof DisconnectResponseSchema>> {
	const response = await apiClient
		.delete(`users/me/integrations/${provider}`)
		.json();
	return DisconnectResponseSchema.parse(response);
}

export async function startIntegrationOAuth(
	provider: string,
): Promise<OAuthStartResponse> {
	const response = await apiClient
		.post("users/me/integrations/oauth-start", { json: { provider } })
		.json();
	return OAuthStartResponseSchema.parse(response);
}
