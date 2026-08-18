// API contract: Admin Auth (R025 backoffice acceso)
// Doctrine: NUNCA mocks dentro de componentes; estos request fns son la única vía.
// MSW intercepta en network y resuelve contra fixtures JSON (cuando NEXT_PUBLIC_MOCK_API=true).
// Detalle ADRs: admin-001 (routing) · admin-002 (cookie + step-up).
//
// Anti-enumeración (vinculante PRD §22.3 · ADR admin-001):
// 401 invalid_credentials se devuelve sin distinguir email-no-existe / password-mal / rol-no-admin.
//
// Lockout (vinculante ADR admin-001 · §3.3 EXECUTION_PLAN T02.02):
// Tras 5 fallos en 15min para mismo (ip, email_lower) → 401 account_locked retry_after_seconds.
// Backend usa Redis para state · MSW dev simula con Map en memoria.
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   GAP-SHAPE (importante): el BackofficeApi real (AuthEndpoints.cs) NO tiene flujo
//     2FA en login. `POST /api/v1/backoffice/auth/login` devuelve directamente
//     `AuthSessionResponse` (userId, sessionId, accessToken, accessTokenExpiresAt,
//     refreshTokenExpiresAt; refreshToken en cookie httpOnly) y rechaza con 403
//     Forbid si el rol no tiene backoffice access. NO existe /2fa/verify ni /recovery
//     ni el envelope {ok,requires_2fa,challenge}. Ese shape strict real vive en
//     `backoffice-auth.contract.ts` (BackofficeAuthSessionResponseSchema).
//   FE-FIRST: este contrato modela el flujo 2FA del DISEÑO (R025.C001-003) contra el
//     mock MSW (challenge + TOTP + recovery codes). Strict-match al mock. La
//     señalización 2FA real es un acuerdo FE↔BE pendiente (igual que TV-705 en app).
//   CASING: el contrato real usa camelCase en request (`remember`) y el contrato
//     mock del diseño mantiene snake_case donde ya está canonizado por el flujo 2FA
//     pendiente (`requires_2fa`, `email_canonical`, `retry_after_seconds`,
//     `remaining_codes`).

import { apiClient } from '@shared/api';
import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// SHARED · AdminAuthErrorSchema (anti-enum genérico)
// ═══════════════════════════════════════════════════════════════════════════

export const AdminAuthErrorCodeSchema = z.enum([
  'invalid_credentials',
  'account_locked',
  'two_factor_required',
  'two_factor_invalid',
  'two_factor_locked',
  'recovery_invalid',
  'recovery_exhausted',
  'session_expired',
  'rate_limited',
]);
export type AdminAuthErrorCode = z.infer<typeof AdminAuthErrorCodeSchema>;

export const AdminAuthErrorSchema = z
  .object({
    ok: z.literal(false),
    code: AdminAuthErrorCodeSchema,
    message: z.string(),
    retry_after_seconds: z.number().int().nonnegative().optional(),
  })
  .strict();
export type AdminAuthError = z.infer<typeof AdminAuthErrorSchema>;

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-admin-login (R-admin.C001 — login estricto anti-enum)
// ═══════════════════════════════════════════════════════════════════════════

export const AdminLoginRequestSchema = z
  .object({
    email: z.string().email().max(254),
    password: z.string().min(1).max(128),
    remember: z.boolean().default(false),
  })
  .strict();
export type AdminLoginRequest = z.infer<typeof AdminLoginRequestSchema>;

// Discriminated union — la API responde un único shape determinístico.
const AdminLoginSuccessSchema = z
  .object({
    ok: z.literal(true),
    /** True si el rol del user requiere 2FA (siempre true para admin per PRD §22.3). */
    requires_2fa: z.boolean(),
    /** Token efímero usado solo durante /admin/login/2fa para identificar la sesión pre-2FA.
     *  En dev mock = `mock-challenge-<uuid>`. En prod = JWT corto firmado HS256 TTL 5min. */
    challenge: z.string().min(8),
    /** Email canónico (lowercased) — UX: prefill 2FA screen sin re-pedir. */
    email_canonical: z.string().email(),
  })
  .strict();

export const AdminLoginResponseSchema = z.discriminatedUnion('ok', [
  AdminLoginSuccessSchema,
  AdminAuthErrorSchema,
]);
export type AdminLoginResponse = z.infer<typeof AdminLoginResponseSchema>;
export type AdminLoginSuccess = z.infer<typeof AdminLoginSuccessSchema>;

export async function adminLoginRequest(body: AdminLoginRequest): Promise<AdminLoginResponse> {
  const parsed = AdminLoginRequestSchema.parse(body);
  // apiClient envuelve ky · throwHttpErrors=false para que 401 retorne body parseable.
  const response = await apiClient
    .post('backoffice/auth/login', { json: parsed, throwHttpErrors: false })
    .json();
  return AdminLoginResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-admin-2fa-verify (R-admin.C002 — TOTP 6 dígitos · EJ-03)
// ═══════════════════════════════════════════════════════════════════════════

export const Admin2FAVerifyRequestSchema = z
  .object({
    challenge: z.string().min(8),
    code: z.string().regex(/^\d{6}$/),
  })
  .strict();
export type Admin2FAVerifyRequest = z.infer<typeof Admin2FAVerifyRequestSchema>;

const Admin2FAVerifySuccessSchema = z
  .object({
    ok: z.literal(true),
    user: z
      .object({
        id: z.string().uuid(),
        email: z.string().email(),
        name: z.string(),
        role: z.enum([
          'super_admin',
          'platform_admin',
          'compliance_officer',
          'dpo',
          'media_ops',
          'partner_ops',
          'sales_internal',
        ]),
      })
      .strict(),
  })
  .strict();

export const Admin2FAVerifyResponseSchema = z.discriminatedUnion('ok', [
  Admin2FAVerifySuccessSchema,
  AdminAuthErrorSchema,
]);
export type Admin2FAVerifyResponse = z.infer<typeof Admin2FAVerifyResponseSchema>;

export async function admin2FAVerifyRequest(
  body: Admin2FAVerifyRequest,
): Promise<Admin2FAVerifyResponse> {
  const parsed = Admin2FAVerifyRequestSchema.parse(body);
  const response = await apiClient
    .post('backoffice/auth/2fa/verify', {
      json: parsed,
      throwHttpErrors: false,
    })
    .json();
  return Admin2FAVerifyResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-admin-recovery (R-admin.C003 — recovery code · EJ-03)
// ═══════════════════════════════════════════════════════════════════════════

export const AdminRecoveryRequestSchema = z
  .object({
    challenge: z.string().min(8),
    code: z.string().regex(/^[A-Z0-9]{8}$/),
  })
  .strict();
export type AdminRecoveryRequest = z.infer<typeof AdminRecoveryRequestSchema>;

const AdminRecoverySuccessSchema = Admin2FAVerifySuccessSchema.extend({
  /** Códigos de recuperación restantes tras consumir este. <=2 muestra warning UI. */
  remaining_codes: z.number().int().min(0),
});
export type AdminRecoverySuccess = z.infer<typeof AdminRecoverySuccessSchema>;

export const AdminRecoveryResponseSchema = z.discriminatedUnion('ok', [
  AdminRecoverySuccessSchema,
  AdminAuthErrorSchema,
]);
export type AdminRecoveryResponse = z.infer<typeof AdminRecoveryResponseSchema>;

export async function adminRecoveryRequest(
  body: AdminRecoveryRequest,
): Promise<AdminRecoveryResponse> {
  const parsed = AdminRecoveryRequestSchema.parse(body);
  const response = await apiClient
    .post('backoffice/auth/recovery', { json: parsed, throwHttpErrors: false })
    .json();
  return AdminRecoveryResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-admin-logout
// ═══════════════════════════════════════════════════════════════════════════

export async function adminLogoutRequest(): Promise<void> {
  await apiClient.post('backoffice/auth/logout', { throwHttpErrors: false });
}

// ═══════════════════════════════════════════════════════════════════════════
// Helpers tipados (UI)
// ═══════════════════════════════════════════════════════════════════════════

export function isAdminLoginSuccess(r: AdminLoginResponse): r is AdminLoginSuccess {
  return r.ok === true;
}

/** Mensaje genérico para mostrar en UI ante cualquier error de credenciales.
 *  Anti-enum: NO expone si es email/password/rol. */
export const ADMIN_LOGIN_GENERIC_ERROR = 'Credenciales no válidas.';

/** Mensaje para mostrar cuando la API está caída o hay un error de red/500. */
export const ADMIN_LOGIN_TECHNICAL_ERROR =
  'Tenemos problemas técnicos y estamos solucionándolo. Por favor, inténtalo más tarde.';

/** Mensaje cuenta bloqueada con countdown (segundos restantes opcional). */
export function formatLockoutMessage(retryAfterSeconds: number | undefined): string {
  if (!retryAfterSeconds || retryAfterSeconds <= 0) {
    return 'Cuenta bloqueada temporalmente.';
  }
  const minutes = Math.ceil(retryAfterSeconds / 60);
  return `Cuenta bloqueada. Reintenta en ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}.`;
}
