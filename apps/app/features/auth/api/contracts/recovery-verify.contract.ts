// API contracts — POST /auth/reset-password/verify + POST /auth/reset-password/token.
// Flujo NUEVO de recuperación vía token en la URL (magic-link). El email lleva un
// link `…/auth/recovery/verify/{token}`; el FE valida el token al cargar y luego
// fija la nueva contraseña con ese mismo token. snake_case en request/response.
//
// Convive con recovery.contract.ts (flujo legacy email + contraseña temporal).

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/reset-password/verify — valida el token al cargar la pantalla.
// Si el token es inválido/caducado el backend devuelve 400/410.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthResetTokenVerifyRequestSchema = z.object({
  token: z.string().min(1),
});
export type AuthResetTokenVerifyRequest = z.infer<typeof AuthResetTokenVerifyRequestSchema>;

export const AuthResetTokenVerifyResponseSchema = z.object({
  valid: z.literal(true),
  email: z.string().email(),
});
export type AuthResetTokenVerifyResponse = z.infer<typeof AuthResetTokenVerifyResponseSchema>;

export async function verifyResetTokenRequest(
  body: AuthResetTokenVerifyRequest,
): Promise<AuthResetTokenVerifyResponse> {
  const parsed = AuthResetTokenVerifyRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/reset-password/verify', { json: parsed }).json();
    return AuthResetTokenVerifyResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/reset-password/token — fija la nueva contraseña con el token.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthResetPasswordWithTokenRequestSchema = z
  .object({
    token: z.string().min(1),
    new_password: z.string().min(8).max(128),
    new_password_confirm: z.string().min(8).max(128),
  })
  .refine((data) => data.new_password === data.new_password_confirm, {
    message: 'passwords_do_not_match',
    path: ['new_password_confirm'],
  });
export type AuthResetPasswordWithTokenRequest = z.infer<
  typeof AuthResetPasswordWithTokenRequestSchema
>;

export const AuthResetPasswordWithTokenResponseSchema = z.object({
  success: z.literal(true),
});
export type AuthResetPasswordWithTokenResponse = z.infer<
  typeof AuthResetPasswordWithTokenResponseSchema
>;

export async function resetPasswordWithTokenRequest(
  body: AuthResetPasswordWithTokenRequest,
): Promise<AuthResetPasswordWithTokenResponse> {
  const parsed = AuthResetPasswordWithTokenRequestSchema.parse(body);
  try {
    const response = await apiClient
      .post('auth/reset-password/token', {
        json: {
          token: parsed.token,
          new_password: parsed.new_password,
        },
      })
      .json();
    return AuthResetPasswordWithTokenResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
