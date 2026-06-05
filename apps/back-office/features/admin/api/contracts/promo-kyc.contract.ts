// API contract: Coupons + KYC/KYB admin (R025.C14 + R025.C15 EJ-13).
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/app/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   GAP-SHAPE+PATH (coupons): el BackofficeApi real SÍ tiene coupons, pero en
//     `GET/POST/PUT /api/v1/backoffice/billing-sales/coupons` (CouponEndpoints.cs →
//     CouponView, CreateCouponCommand, UpdateCouponCommand) con OTRO shape (no este
//     PromoCode con restriction/redemptionRate/revenueImpact). Este contrato apunta a
//     `backoffice/coupons` (mock) con el modelo promo del diseño R025.C14. Al cablear
//     el real: alinear path a `billing-sales/coupons` + reconciliar shape con Pedro.
//   FE-FIRST (kyc): no existe endpoint KYC/KYB en BackofficeApi real. → strict-match
//     al mock (MOCK_KYC_ADMIN). camelCase. queueCounts usa z.record (no .strict).

import { apiClient } from '@shared/api';
import { z } from 'zod';

// ─── Coupons (promo_codes) ──────────────────────────────────────

export const CouponTypeSchema = z.enum([
  'percentage', // X% off
  'fixed', // X€ off
  'trial_extend', // +N días trial
  'bundle_unlock', // unlock plan superior temporal
]);
export type CouponType = z.infer<typeof CouponTypeSchema>;

export const CouponRestrictionSchema = z
  .object({
    /** Lista planes elegibles · null = todos. */
    plans: z.array(z.string()).nullable(),
    /** Países ISO · null = global. */
    countries: z.array(z.string()).nullable(),
    /** ID distribuidor exclusive · null = no exclusivo. */
    distributorId: z.string().nullable(),
    /** Solo nuevos usuarios. */
    newUsersOnly: z.boolean(),
  })
  .strict();

export const PromoCodeSchema = z
  .object({
    id: z.string(),
    code: z.string(),
    type: CouponTypeSchema,
    /** % si percentage, € si fixed, días si trial_extend. */
    value: z.number().positive(),
    validFrom: z.string().datetime(),
    validUntil: z.string().datetime(),
    maxUses: z.number().int().positive().nullable(),
    maxUsesPerUser: z.number().int().positive(),
    currentUses: z.number().int().nonnegative(),
    restriction: CouponRestrictionSchema,
    campaignId: z.string().nullable(),
    campaignName: z.string().nullable(),
    status: z.enum(['active', 'paused', 'expired', 'depleted']),
    /** Métricas. */
    redemptionRate: z.number().min(0).max(1),
    revenueImpactEur: z.number(),
    createdAt: z.string().datetime(),
    createdBy: z.string(),
  })
  .strict();
export type PromoCode = z.infer<typeof PromoCodeSchema>;

export const CouponsAdminSchema = z
  .object({
    codes: z.array(PromoCodeSchema),
    metrics: z
      .object({
        activeCodes: z.number().int().nonnegative(),
        totalRedemptions30d: z.number().int().nonnegative(),
        totalDiscountEur30d: z.number().nonnegative(),
        avgRedemptionRate: z.number().min(0).max(1),
      })
      .strict(),
  })
  .strict();
export type CouponsAdmin = z.infer<typeof CouponsAdminSchema>;

export async function fetchCouponsAdmin(): Promise<CouponsAdmin> {
  const response = await apiClient.get('backoffice/coupons', { throwHttpErrors: false }).json();
  return CouponsAdminSchema.parse(response);
}

export const CreatePromoCodeRequestSchema = z
  .object({
    code: z.string().min(3).max(40),
    type: CouponTypeSchema,
    value: z.number().positive(),
    validFrom: z.string().datetime(),
    validUntil: z.string().datetime(),
    maxUses: z.number().int().positive().nullable(),
    maxUsesPerUser: z.number().int().positive(),
    plans: z.array(z.string()).nullable(),
    newUsersOnly: z.boolean(),
  })
  .strict();
export type CreatePromoCodeRequest = z.infer<typeof CreatePromoCodeRequestSchema>;

export async function postCreatePromoCode(body: CreatePromoCodeRequest): Promise<void> {
  await apiClient.post('backoffice/coupons', {
    json: body,
    throwHttpErrors: false,
  });
}

export async function patchPromoCodeStatus(id: string, status: 'active' | 'paused'): Promise<void> {
  await apiClient.patch(`backoffice/coupons/${id}`, {
    json: { status },
    throwHttpErrors: false,
  });
}

// ─── KYC / KYB ──────────────────────────────────────────────────

export const KycQueueTypeSchema = z.enum([
  'professional',
  'distributor',
  'advertiser',
  'kyb_organization',
]);
export type KycQueueType = z.infer<typeof KycQueueTypeSchema>;

export const KycRiskLevelSchema = z.enum(['low', 'medium', 'high']);
export type KycRiskLevel = z.infer<typeof KycRiskLevelSchema>;

export const KycExtractedDataSchema = z
  .object({
    fullName: z.string(),
    documentType: z.enum(['dni', 'passport', 'nie', 'driving_license', 'tax_id']),
    documentNumber: z.string(),
    dateOfBirth: z.string().nullable(),
    country: z.string(),
    /** Org legal name · null si profesional individual. */
    orgLegalName: z.string().nullable(),
    /** VAT/CIF · null si individual. */
    vatNumber: z.string().nullable(),
  })
  .strict();

export const KycRiskScoreSchema = z
  .object({
    level: KycRiskLevelSchema,
    /** 0-100 score. */
    score: z.number().int().min(0).max(100),
    /** Flags textuales · ej. "PEP match", "high-risk country". */
    flags: z.array(z.string()),
  })
  .strict();

export const KycCaseSchema = z
  .object({
    id: z.string(),
    queueType: KycQueueTypeSchema,
    userId: z.string().uuid(),
    userEmail: z.string().email(),
    /** Provider externo. */
    provider: z.enum(['veriff', 'sumsub']),
    providerSessionId: z.string(),
    submittedAt: z.string().datetime(),
    /** ms desde submitted. */
    ageMs: z.number().int().nonnegative(),
    status: z.enum(['pending', 'in_review', 'approved', 'rejected', 'info_requested']),
    extractedData: KycExtractedDataSchema,
    riskScore: KycRiskScoreSchema,
    /** URLs documentos en provider. */
    documentUrls: z.array(z.string()),
  })
  .strict();
export type KycCase = z.infer<typeof KycCaseSchema>;

export const KycAdminSchema = z
  .object({
    cases: z.array(KycCaseSchema),
    /** Counts por queue. */
    queueCounts: z.record(KycQueueTypeSchema, z.number().int().nonnegative()),
    /** SLA breaches (>72h) total. */
    slaBreachCount: z.number().int().nonnegative(),
  })
  .strict();
export type KycAdmin = z.infer<typeof KycAdminSchema>;

export async function fetchKycAdmin(): Promise<KycAdmin> {
  const response = await apiClient.get('backoffice/kyc', { throwHttpErrors: false }).json();
  return KycAdminSchema.parse(response);
}

export async function postKycDecide(
  id: string,
  decision: 'approve' | 'reject' | 'request_info',
  reason: string,
): Promise<void> {
  await apiClient.post(`backoffice/kyc/${id}/decide`, {
    json: { decision, reason },
    throwHttpErrors: false,
  });
}
