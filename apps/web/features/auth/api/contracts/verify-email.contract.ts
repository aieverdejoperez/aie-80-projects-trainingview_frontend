// API contracts — POST /auth/verify-email + POST /auth/resend-verification (R01.C08).
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import type { AuthLoginResponse } from './_shared';
import { AuthLoginResponseSchema } from './login.contract';

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/verify-email (con el OTP de 6 dígitos del email)
// ═══════════════════════════════════════════════════════════════════════════

export const AuthVerifyEmailRequestSchema = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/),
});
export type AuthVerifyEmailRequest = z.infer<typeof AuthVerifyEmailRequestSchema>;

// Reusa el envelope de login (devuelve sesión iniciada tras verificar).
export const AuthVerifyEmailResponseSchema = AuthLoginResponseSchema;
export type AuthVerifyEmailResponse = AuthLoginResponse;

export async function verifyEmailRequest(
  body: AuthVerifyEmailRequest,
): Promise<AuthVerifyEmailResponse> {
  const parsed = AuthVerifyEmailRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/verify-email', { json: parsed }).json();
    return AuthVerifyEmailResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/resend-verification (reenviar OTP con cooldown)
// ═══════════════════════════════════════════════════════════════════════════

export const AuthResendVerificationRequestSchema = z.object({
  email: z.string().email(),
});
export type AuthResendVerificationRequest = z.infer<typeof AuthResendVerificationRequestSchema>;

export const AuthResendVerificationResponseSchema = z
  .object({
    sent: z.literal(true),
    cooldown_seconds: z.number().int().positive().optional(),
    cooldownSeconds: z.number().int().positive().optional(),
  })
  .transform((response) => {
    const cooldown_seconds = response.cooldown_seconds ?? response.cooldownSeconds;

    if (!cooldown_seconds) {
      throw new Error('Invalid resend verification response');
    }

    return {
      sent: true as const,
      cooldown_seconds,
    };
  });
export type AuthResendVerificationResponse = z.infer<typeof AuthResendVerificationResponseSchema>;

export async function resendVerificationRequest(
  body: AuthResendVerificationRequest,
): Promise<AuthResendVerificationResponse> {
  const parsed = AuthResendVerificationRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/resend-verification', { json: parsed }).json();
    return AuthResendVerificationResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
