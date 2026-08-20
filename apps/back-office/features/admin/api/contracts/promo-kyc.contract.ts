// API contract: Coupons + KYC/KYB admin (R025.C14 + R025.C15 EJ-13).
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   BE-REAL (coupons): el módulo BillingSales del BackofficeApi YA implementa estos
//     endpoints de verdad (CouponEndpoints.cs · grupo /api/v1/backoffice/billing-sales).
//     El apiClient añade el prefijo /api[/v1] una vez; aquí los paths van sin él.
//
//     GET  /coupons        → IReadOnlyList<CouponView>
//     GET  /coupons/{id}   → CouponView
//     POST /coupons        {CreateCouponCommand} → CouponView (201)
//     PUT  /coupons/{id}   {UpdateCouponCommand} → CouponView (200)
//
//     CouponView (Application/Coupons/Shared/CouponView.cs · camelCase):
//       id(guid) · code(string) · discountType(string "Percent"|"Amount") ·
//       discountValue(decimal) · startsOn(DateOnly?) · expiresOn(DateOnly?) ·
//       maxRedemptions(int?) · redemptionCount(int) · isActive(bool).
//     OJO asimetría enum PriceModifier (Shared/Domain/Constants/PriceModifier.cs ·
//       Percent=1, Amount=2): el View lo serializa como STRING (.ToString()), pero
//       los Command lo reciben como NÚMERO (no hay JsonStringEnumConverter en el
//       host BackofficeApi → System.Text.Json deserializa enums desde su valor int).
//       → response: z.enum(['Percent','Amount']); request: PriceModifierValueSchema (1|2).
//     DateOnly viaja como "YYYY-MM-DD".
//   FE-FIRST (kyc): no existe endpoint KYC/KYB en BackofficeApi real. → strict-match
//     al mock (MOCK_KYC_ADMIN). camelCase. queueCounts usa z.record (no .strict).

import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { BillingPlanSchema } from './comm-billing.contract';

// ─── Coupons (BillingSales) ─────────────────────────────────────

const COUPONS = 'backoffice/billing-sales/coupons';

/** PriceModifier serializado como string en CouponView (.ToString()). */
export const DiscountTypeSchema = z.enum(['Percent', 'Amount']);
export type DiscountType = z.infer<typeof DiscountTypeSchema>;

/** PriceModifier en los Command: valor int del enum (Percent=1, Amount=2). */
export const PriceModifierValueSchema = z.union([z.literal(1), z.literal(2)]);
export type PriceModifierValue = z.infer<typeof PriceModifierValueSchema>;

export const DISCOUNT_TYPE_TO_VALUE: Record<DiscountType, PriceModifierValue> = {
  Percent: 1,
  Amount: 2,
};

/** Fecha sin hora "YYYY-MM-DD" (DateOnly del backend). */
const DateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha YYYY-MM-DD');

export const CouponSchema = z
  .object({
    id: z.string().uuid(),
    code: z.string(),
    discountType: DiscountTypeSchema,
    discountValue: z.number().positive(),
    startsOn: DateOnlySchema.nullable(),
    expiresOn: DateOnlySchema.nullable(),
    maxRedemptions: z.number().int().positive().nullable(),
    redemptionCount: z.number().int().nonnegative(),
    isActive: z.boolean(),
    validForPlans: z.array(BillingPlanSchema).nullable(),
  })
  .strict();
export type Coupon = z.infer<typeof CouponSchema>;

export async function fetchCoupons(): Promise<Coupon[]> {
  const response = await apiClient.get(COUPONS, { throwHttpErrors: false }).json();
  return z.array(CouponSchema).parse(response);
}

export async function fetchCoupon(id: string): Promise<Coupon> {
  const response = await apiClient.get(`${COUPONS}/${id}`, { throwHttpErrors: false }).json();
  return CouponSchema.parse(response);
}

// CreateCouponCommand: code, discountType(PriceModifier), discountValue,
// startsOn?, expiresOn?, maxRedemptions?, isActive=true.
export const CreateCouponRequestSchema = z
  .object({
    code: z.string().trim().min(3).max(40),
    discountType: PriceModifierValueSchema,
    discountValue: z.number().positive(),
    startsOn: DateOnlySchema.nullable().optional(),
    expiresOn: DateOnlySchema.nullable().optional(),
    maxRedemptions: z.number().int().positive().nullable().optional(),
    isActive: z.boolean().optional(),
    validForPlans: z.array(BillingPlanSchema).nullable().optional(),
  })
  .strict();
export type CreateCouponRequest = z.infer<typeof CreateCouponRequestSchema>;

export async function createCoupon(input: CreateCouponRequest): Promise<Coupon> {
  const body = CreateCouponRequestSchema.parse(input);
  const response = await apiClient.post(COUPONS, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear la licencia.',
    'No tienes permisos para crear licencias.',
  );
  return CouponSchema.parse(payload);
}

// UpdateCouponCommand: todos los campos opcionales (partial update).
export const UpdateCouponRequestSchema = z
  .object({
    code: z.string().trim().min(3).max(40).optional(),
    discountType: PriceModifierValueSchema.optional(),
    discountValue: z.number().positive().optional(),
    startsOn: DateOnlySchema.nullable().optional(),
    expiresOn: DateOnlySchema.nullable().optional(),
    maxRedemptions: z.number().int().positive().nullable().optional(),
    isActive: z.boolean().optional(),
    validForPlans: z.array(BillingPlanSchema).nullable().optional(),
  })
  .strict();
export type UpdateCouponRequest = z.infer<typeof UpdateCouponRequestSchema>;

export async function updateCoupon(id: string, input: UpdateCouponRequest): Promise<Coupon> {
  const body = UpdateCouponRequestSchema.parse(input);
  const response = await apiClient.put(`${COUPONS}/${id}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la licencia.',
    'No tienes permisos para actualizar licencias.',
  );
  return CouponSchema.parse(payload);
}

/** Conveniencia: activar/pausar un cupón (PUT parcial isActive). */
export async function setCouponActive(id: string, isActive: boolean): Promise<Coupon> {
  return updateCoupon(id, { isActive });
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
