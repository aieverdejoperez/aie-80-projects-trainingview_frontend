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
//   · 2FA enroll/verify/disable/regenerate → FE-first, transport-mock.
//       El backend NO expone hoy ningún endpoint /auth/2fa/*. El mock MSW + los
//       fixtures SON la spec ejecutable. Cuando Pedro implemente 2FA, este shape
//       es el contrato que debe cumplir.
//
// ── Findings FE↔BE ─────────────────────────────────────────────────────────
//   F-SEC1 · El response real del backend es camelCase `sessionsInvalidated`.
//            El contrato FE usaba snake_case `sessions_invalidated` → CORREGIDO
//            a camelCase (D3). Consumidor (password-change-form.tsx) alineado.
//   F-SEC2 · Todo el flujo 2FA (/auth/2fa/*) NO existe en el backend. Es FE-first.
//            Requiere ticket para que Pedro lo implemente alineado a este contrato.

import { z } from 'zod';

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

// 2FA endpoints: FE-first (transport-mock). Casing snake_case por coherencia con el
// resto del shape FE-first del feature (handle/bio/...); el contrato lo fija el mock.
export const TwoFaEnrollStartResponseSchema = z
  .object({
    enrollment_id: z.string().min(1),
    qr_code_data_url: z.string().min(1),
    secret: z.string().min(16),
    uri: z.string().startsWith('otpauth://'),
  })
  .strict();
export type TwoFaEnrollStartResponse = z.infer<typeof TwoFaEnrollStartResponseSchema>;

export async function twoFaEnrollStart(): Promise<TwoFaEnrollStartResponse> {
  const response = await apiClient.post('auth/2fa/enroll/start').json();
  return TwoFaEnrollStartResponseSchema.parse(response);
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
  const response = await apiClient.post('auth/2fa/enroll/verify', { json: parsed }).json();
  return TwoFaEnrollVerifyResponseSchema.parse(response);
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
  const response = await apiClient.post('auth/2fa/disable', { json: parsed }).json();
  return TwoFaDisableResponseSchema.parse(response);
}

export async function twoFaRegenerateRecoveryCodes(): Promise<TwoFaEnrollVerifyResponse> {
  const response = await apiClient.post('auth/2fa/regenerate-recovery').json();
  return TwoFaEnrollVerifyResponseSchema.parse(response);
}
