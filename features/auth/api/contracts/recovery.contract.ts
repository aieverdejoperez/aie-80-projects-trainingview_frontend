// API contracts — POST /auth/forgot-password + POST /auth/reset-password
// (R01.C16 + R01.C17). Recovery flow completo de contraseña olvidada.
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

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/reset-password — confirmar con contraseña temporal + nueva.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthRecoveryConfirmRequestSchema = z
  .object({
    email: z.string().email(),
    temporary_password: z.string().min(4).max(64),
    new_password: z.string().min(8).max(128),
    new_password_confirm: z.string().min(8).max(128),
  })
  .refine((data) => data.new_password === data.new_password_confirm, {
    message: 'passwords_do_not_match',
    path: ['new_password_confirm'],
  });
export type AuthRecoveryConfirmRequest = z.infer<typeof AuthRecoveryConfirmRequestSchema>;

export const AuthRecoveryConfirmResponseSchema = z.object({
  success: z.literal(true),
});
export type AuthRecoveryConfirmResponse = z.infer<typeof AuthRecoveryConfirmResponseSchema>;

export async function recoveryConfirmRequest(
  body: AuthRecoveryConfirmRequest,
): Promise<AuthRecoveryConfirmResponse> {
  const parsed = AuthRecoveryConfirmRequestSchema.parse(body);
  try {
    const response = await apiClient
      .post('auth/reset-password', {
        json: {
          email: parsed.email,
          temporaryPassword: parsed.temporary_password,
          newPassword: parsed.new_password,
        },
      })
      .json();
    return AuthRecoveryConfirmResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
