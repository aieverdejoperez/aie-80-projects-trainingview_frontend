// API contracts — POST /auth/forgot-password (R01.C16).
// Solicitud de recuperación de contraseña (anti-enum). El enlace con token del
// email lleva al flujo nuevo /auth/recovery/verify/[token] (recovery-verify.contract.ts).
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/forgot-password — pedir email de recuperación. Anti-enum.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthRecoveryRequestSchema = z.object({
  email: z.string().email(),
});
export type AuthRecoveryRequest = z.infer<typeof AuthRecoveryRequestSchema>;

export const AuthRecoveryRequestResponseSchema = z
  .object({
    sent: z.literal(true),
    // Same response whether email exists (anti-enum).
    cooldown_seconds: z.number().int().positive().optional(),
    cooldownSeconds: z.number().int().positive().optional(),
  })
  .transform((response) => {
    const cooldown_seconds = response.cooldown_seconds ?? response.cooldownSeconds;

    if (!cooldown_seconds) {
      throw new Error('Invalid recovery request response');
    }

    return {
      sent: true as const,
      cooldown_seconds,
    };
  });
export type AuthRecoveryRequestResponse = z.infer<typeof AuthRecoveryRequestResponseSchema>;

export async function recoveryRequestRequest(
  body: AuthRecoveryRequest,
): Promise<AuthRecoveryRequestResponse> {
  const parsed = AuthRecoveryRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/forgot-password', { json: parsed }).json();
    return AuthRecoveryRequestResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
