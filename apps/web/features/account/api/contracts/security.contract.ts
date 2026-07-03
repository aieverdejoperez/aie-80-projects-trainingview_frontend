// API contract — Seguridad: cambio de contraseña + 2FA (enroll/verify/disable/regenerate).
// R24.C02 §1-§2.
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Patrón de referencia: profile.contract.ts. Casing canónico camelCase (D3),
// `.strict()`, sin `.passthrough()`, mock alineado al shape strict.
//
// ── Naturaleza de cada endpoint ────────────────────────────────────────────
//   · POST auth/change-password → REAL-BE. Verificado contra
//       backend/src/apps/webApi/Endpoints/IdentityAccess/AuthEndpoints.cs:146
//       Request  : ChangePasswordCommand(currentPassword, newPassword)  (camelCase)
//       Response : ChangePasswordResponse(ok: bool, sessionsInvalidated: int)  (camelCase)
//   · 2FA enroll/verify/disable/regenerate → REAL-BE cuando el transporte pega
//       al backend real. En modo mock siguen existiendo handlers MSW para dev
//       offline, pero el contrato ya está alineado con el backend.
//
// ── Findings FE↔BE ─────────────────────────────────────────────────────────
//   F-SEC1 · El response real del backend es camelCase `sessionsInvalidated`.
//            El contrato FE usaba snake_case `sessions_invalidated` → CORREGIDO
//            a camelCase (D3). Consumidor (password-change-form.tsx) alineado.
//   F-SEC2 · El flujo 2FA (/auth/2fa/*) ya existe en backend y también tiene
//            soporte mock. El frontend debe poder distinguir ambos transportes
//            sin cambiar el shape del contrato.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-change-password — REAL-BE (camelCase)
// Validación local (front compara antigua + 2× nueva sin llamar back).
// El backend recibe { currentPassword, newPassword } y devuelve { ok, sessionsInvalidated }.
// ═══════════════════════════════════════════════════════════════════════════

// NB: este schema es el contrato del FORMULARIO (react-hook-form), no el del wire.
// El wire a backend se mapea a { currentPassword, newPassword } en la fn de abajo.
// `.strict()` antes de `.refine()` para rechazar campos inesperados del form.
export const ChangePasswordRequestSchema = z
  .object({
    current_password: z.string().min(1),
    new_password: z.string().min(8).max(128),
    new_password_confirm: z.string().min(8).max(128),
  })
  .strict()
  .refine((d) => d.new_password === d.new_password_confirm, {
    message: 'mismatch',
    path: ['new_password_confirm'],
  })
  .refine((d) => d.current_password !== d.new_password, {
    message: 'must_be_different',
    path: ['new_password'],
  });
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;

export const ChangePasswordResponseSchema = z
  .object({
    ok: z.literal(true),
    sessionsInvalidated: z.number().int().nonnegative(),
  })
  .strict();
export type ChangePasswordResponse = z.infer<typeof ChangePasswordResponseSchema>;

export async function changePasswordRequest(
  body: ChangePasswordRequest,
): Promise<ChangePasswordResponse> {
  const parsed = ChangePasswordRequestSchema.parse(body);
  try {
    const response = await apiClient
      .post('auth/change-password', {
        json: {
          currentPassword: parsed.current_password,
          newPassword: parsed.new_password,
        },
      })
      .json();
    return ChangePasswordResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// API · 2FA Enrollment + Management
// ═══════════════════════════════════════════════════════════════════════════

// 2FA endpoints: mismo shape en backend real y mock. Casing snake_case por coherencia
// con el resto del feature; el contrato debe mantenerse estable en ambos transportes.
export const TwoFaEnrollStartResponseSchema = z
  .object({
    enrollment_id: z.string().min(1),
    qr_code_data_url: z.string().min(1),
    secret: z.string().min(16),
    uri: z.string().startsWith('otpauth://'),
  })
  .strict();
export type TwoFaEnrollStartResponse = z.infer<typeof TwoFaEnrollStartResponseSchema>;

export const TwoFaStatusResponseSchema = z
  .object({
    status: z.enum(['disabled', 'pending', 'enabled']),
    isEnabled: z.boolean(),
    enabledAt: z.string().datetime().nullable(),
    enrollmentExpiresAt: z.string().datetime().nullable(),
  })
  .strict();
export type TwoFaStatusResponse = z.infer<typeof TwoFaStatusResponseSchema>;

export async function twoFaStatus(): Promise<TwoFaStatusResponse> {
  try {
    const response = await apiClient.get('auth/2fa/status').json();
    return TwoFaStatusResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

export async function twoFaEnrollStart(): Promise<TwoFaEnrollStartResponse> {
  try {
    const response = await apiClient.post('auth/2fa/enroll/start').json();
    return TwoFaEnrollStartResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

export const TwoFaEnrollVerifyRequestSchema = z
  .object({
    enrollment_id: z.string().min(1),
    code: z.string().regex(/^\d{6}$/),
  })
  .strict();
export type TwoFaEnrollVerifyRequest = z.infer<typeof TwoFaEnrollVerifyRequestSchema>;

export const TwoFaEnrollVerifyResponseSchema = z
  .object({
    enrolled: z.literal(true),
    recovery_codes: z.array(z.string().length(10)).length(10),
  })
  .strict();
export type TwoFaEnrollVerifyResponse = z.infer<typeof TwoFaEnrollVerifyResponseSchema>;

export async function twoFaEnrollVerify(
  body: TwoFaEnrollVerifyRequest,
): Promise<TwoFaEnrollVerifyResponse> {
  const parsed = TwoFaEnrollVerifyRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/2fa/enroll/verify', { json: parsed }).json();
    return TwoFaEnrollVerifyResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

export const TwoFaDisableRequestSchema = z
  .object({
    current_password: z.string().min(1),
    totp_code: z.string().regex(/^\d{6}$/),
  })
  .strict();
export type TwoFaDisableRequest = z.infer<typeof TwoFaDisableRequestSchema>;

export const TwoFaDisableResponseSchema = z.object({ ok: z.literal(true) }).strict();
export type TwoFaDisableResponse = z.infer<typeof TwoFaDisableResponseSchema>;

export async function twoFaDisable(body: TwoFaDisableRequest): Promise<TwoFaDisableResponse> {
  const parsed = TwoFaDisableRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/2fa/disable', { json: parsed }).json();
    return TwoFaDisableResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

export async function twoFaRegenerateRecoveryCodes(): Promise<TwoFaEnrollVerifyResponse> {
  try {
    const response = await apiClient.post('auth/2fa/regenerate-recovery').json();
    return TwoFaEnrollVerifyResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
