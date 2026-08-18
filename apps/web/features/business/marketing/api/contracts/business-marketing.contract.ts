// API contract — MARKETING del negocio del coach (campañas + código de referido).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del gestor de negocio (business/*). Este
// contrato es la SPEC EJECUTABLE que el FE espera; el mock (business-marketing.handlers.ts
// + fixtures/business-marketing.json) ES la spec y el response schema hace strict-match a él.
// Ruta prevista (prefijo /api/v1 lo añade apiClient): GET business/marketing.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de cerrar el contrato.
// Casing camelCase end-to-end.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/** Canal de la campaña de marketing. */
export const CampaignChannelSchema = z.enum(['email', 'social', 'referral']);
export type CampaignChannel = z.infer<typeof CampaignChannelSchema>;

/** Estado de la campaña. */
export const CampaignStatusSchema = z.enum(['planned', 'active', 'paused', 'finished']);
export type CampaignStatus = z.infer<typeof CampaignStatusSchema>;

/** Campaña de marketing del coach. */
export const MarketingCampaignSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    channel: CampaignChannelSchema,
    status: CampaignStatusSchema,
    /** Personas alcanzadas. */
    reach: z.number().int().min(0),
    /** Conversiones atribuidas a la campaña. */
    conversions: z.number().int().min(0),
  })
  .strict();
export type MarketingCampaign = z.infer<typeof MarketingCampaignSchema>;

export const BusinessMarketingSchema = z
  .object({
    campaigns: z.array(MarketingCampaignSchema),
    /** Código de referido del coach (para compartir). */
    referralCode: z.string().min(1),
  })
  .strict();
export type BusinessMarketing = z.infer<typeof BusinessMarketingSchema>;

/** GET business/marketing → campañas + código de referido del coach. */
export async function getBusinessMarketing(): Promise<BusinessMarketing> {
  const response = await apiClient.get('business/marketing').json();
  return BusinessMarketingSchema.parse(response);
}
