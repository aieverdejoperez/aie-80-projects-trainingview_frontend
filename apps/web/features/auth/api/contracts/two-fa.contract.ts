// API contracts — POST /auth/2fa/verify + POST /auth/2fa/recovery (R01.C04).
// Llamados tras login cuando response.requires_2fa === true.
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import { AuthCurrentUserResponseSchema, AuthTokenSchema } from './_shared';

// ─── SHARED RESPONSE ENVELOPE (verify + recovery devuelven la misma forma) ──

export const Auth2faVerifyResponseSchema = z.object({
  verified: z.literal(true),
  user: AuthCurrentUserResponseSchema,
  token: AuthTokenSchema,
  sessionId: z.string().uuid().optional(),
  session_id: z.string().uuid().optional(),
  accessToken: z.string().min(1).optional(),
  access_token: z.string().min(1).optional(),
  accessTokenExpiresAt: z.string().min(1).optional(),
  access_token_expires_at: z.string().min(1).optional(),
  refreshTokenExpiresAt: z.string().min(1).optional(),
  refresh_token_expires_at: z.string().min(1).optional(),
});
export type Auth2faVerifyResponse = z.infer<typeof Auth2faVerifyResponseSchema>;

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/2fa/verify — código TOTP de 6 dígitos
// ═══════════════════════════════════════════════════════════════════════════

export const Auth2faVerifyRequestSchema = z.object({
  challenge_token: z.string().min(10),
  code: z.string().regex(/^\d{6}$/),
});
export type Auth2faVerifyRequest = z.infer<typeof Auth2faVerifyRequestSchema>;

export async function twoFaVerifyRequest(
  body: Auth2faVerifyRequest,
): Promise<Auth2faVerifyResponse> {
  const parsed = Auth2faVerifyRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/2fa/verify', { json: parsed }).json();
    return Auth2faVerifyResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/2fa/recovery — código de respaldo single-use
// ═══════════════════════════════════════════════════════════════════════════

export const Auth2faRecoveryRequestSchema = z.object({
  challenge_token: z.string().min(10),
  recovery_code: z.string().min(8),
});
export type Auth2faRecoveryRequest = z.infer<typeof Auth2faRecoveryRequestSchema>;

export async function twoFaRecoveryRequest(
  body: Auth2faRecoveryRequest,
): Promise<Auth2faVerifyResponse> {
  const parsed = Auth2faRecoveryRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/2fa/recovery', { json: parsed }).json();
    return Auth2faVerifyResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
