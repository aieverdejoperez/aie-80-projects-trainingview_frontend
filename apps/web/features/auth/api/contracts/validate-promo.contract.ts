// API contract — POST /auth/validate-promo (R002.C006 register form — cupón/licencia).
// Validación inline: cupón aplica descuento al primer periodo · licencia desbloquea
// SKU específico (free/club/center). Anti-enum: misma respuesta para códigos no
// existentes / expirados (`{ valid: false, reason: ... }`).
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

export const AuthPromoTypeSchema = z.enum(['coupon', 'license']);
export type AuthPromoType = z.infer<typeof AuthPromoTypeSchema>;

export const AuthValidatePromoRequestSchema = z
  .object({
    code: z.string().trim().min(3).max(40),
    type: AuthPromoTypeSchema,
  })
  .strict();
export type AuthValidatePromoRequest = z.infer<typeof AuthValidatePromoRequestSchema>;

// Discriminated union strict: cada variante cierra sus campos. Los `.optional()` son
// por diseño (coupon vs license comparten variante `valid:true`), no laxitud.
export const AuthValidatePromoResponseSchema = z.discriminatedUnion('valid', [
  z
    .object({
      valid: z.literal(true),
      type: AuthPromoTypeSchema,
      /** Coupon: % descuento sobre primer periodo. License: ignorar. */
      discount_percent: z.number().int().min(0).max(100).optional(),
      /** Coupon: período aplicable (1 = primer mes/año). */
      cycles: z.number().int().positive().optional(),
      /** License: SKU desbloqueado (e.g. `club_basic`, `free`). Coupon: ignorar. */
      plan_unlocked: z.string().optional(),
      /** ISO8601 — caducidad del código (no del descuento). */
      expires_at: z.string().datetime().optional(),
      /** Texto humano para confirmación: "20% de descuento durante 3 meses". */
      label: z.string(),
    })
    .strict(),
  z
    .object({
      valid: z.literal(false),
      reason: z.enum(['not_found', 'expired', 'used', 'wrong_type']),
    })
    .strict(),
]);
export type AuthValidatePromoResponse = z.infer<typeof AuthValidatePromoResponseSchema>;

export async function validatePromoRequest(
  body: AuthValidatePromoRequest,
): Promise<AuthValidatePromoResponse> {
  const parsed = AuthValidatePromoRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/validate-promo', { json: parsed }).json();
    return AuthValidatePromoResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
