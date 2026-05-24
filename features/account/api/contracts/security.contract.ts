// API contract — Seguridad: cambio de contraseña + 2FA (enroll/verify/disable/regenerate).
// R24.C02 §1-§2.
//
// Migrado de `lib/api/contracts/account.contract.ts` en TV-527.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-change-password
// Validación local (front compara antigua + 2× nueva sin llamar back).
// Endpoint solo recibe { current, new } y devuelve sessions_invalidated.
// ═══════════════════════════════════════════════════════════════════════════

export const ChangePasswordRequestSchema = z
  .object({
    current_password: z.string().min(1),
    new_password: z.string().min(8).max(128),
    new_password_confirm: z.string().min(8).max(128),
  })
  .refine((d) => d.new_password === d.new_password_confirm, {
    message: 'mismatch',
    path: ['new_password_confirm'],
  })
  .refine((d) => d.current_password !== d.new_password, {
    message: 'must_be_different',
    path: ['new_password'],
  });
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;

export const ChangePasswordResponseSchema = z.object({
  ok: z.literal(true),
  sessions_invalidated: z.number().int().nonnegative(),
});
export type ChangePasswordResponse = z.infer<typeof ChangePasswordResponseSchema>;

export async function changePasswordRequest(
  body: ChangePasswordRequest,
): Promise<ChangePasswordResponse> {
  const parsed = ChangePasswordRequestSchema.parse(body);
  const response = await apiClient
    .post('auth/change-password', {
      json: {
        currentPassword: parsed.current_password,
        newPassword: parsed.new_password,
      },
    })
    .json();
  return ChangePasswordResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API · 2FA Enrollment + Management
// ═══════════════════════════════════════════════════════════════════════════

export const TwoFaEnrollStartResponseSchema = z.object({
  enrollment_id: z.string(),
  qr_code_data_url: z.string(),
  secret: z.string().min(16),
  uri: z.string().startsWith('otpauth://'),
});
export type TwoFaEnrollStartResponse = z.infer<typeof TwoFaEnrollStartResponseSchema>;

export async function twoFaEnrollStart(): Promise<TwoFaEnrollStartResponse> {
  const response = await apiClient.post('auth/2fa/enroll/start').json();
  return TwoFaEnrollStartResponseSchema.parse(response);
}

export const TwoFaEnrollVerifyRequestSchema = z.object({
  enrollment_id: z.string(),
  code: z.string().regex(/^\d{6}$/),
});
export type TwoFaEnrollVerifyRequest = z.infer<typeof TwoFaEnrollVerifyRequestSchema>;

export const TwoFaEnrollVerifyResponseSchema = z.object({
  enrolled: z.literal(true),
  recovery_codes: z.array(z.string().length(10)).length(10),
});
export type TwoFaEnrollVerifyResponse = z.infer<typeof TwoFaEnrollVerifyResponseSchema>;

export async function twoFaEnrollVerify(
  body: TwoFaEnrollVerifyRequest,
): Promise<TwoFaEnrollVerifyResponse> {
  const parsed = TwoFaEnrollVerifyRequestSchema.parse(body);
  const response = await apiClient.post('auth/2fa/enroll/verify', { json: parsed }).json();
  return TwoFaEnrollVerifyResponseSchema.parse(response);
}

export const TwoFaDisableRequestSchema = z.object({
  current_password: z.string().min(1),
  totp_code: z.string().regex(/^\d{6}$/),
});
export type TwoFaDisableRequest = z.infer<typeof TwoFaDisableRequestSchema>;

export async function twoFaDisable(body: TwoFaDisableRequest): Promise<{ ok: true }> {
  const parsed = TwoFaDisableRequestSchema.parse(body);
  const response = (await apiClient.post('auth/2fa/disable', { json: parsed }).json()) as {
    ok: true;
  };
  return response;
}

export async function twoFaRegenerateRecoveryCodes(): Promise<TwoFaEnrollVerifyResponse> {
  const response = await apiClient.post('auth/2fa/regenerate-recovery').json();
  return TwoFaEnrollVerifyResponseSchema.parse(response);
}
