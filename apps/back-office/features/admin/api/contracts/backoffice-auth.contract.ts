// API contract: Backoffice auth REAL (BackofficeApi · AuthEndpoints.cs).
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad del backend (read-only review) ───────────────────────────────────
//   REAL-BE · POST /api/v1/backoffice/auth/login → AuthSessionResponse (200) =
//     { userId, sessionId, accessToken, accessTokenExpiresAt, refreshTokenExpiresAt }
//     5 campos, todos requeridos, camelCase. refreshToken va en cookie httpOnly
//     (no en body). 403 Forbid si el rol no tiene backoffice access.
//     Fuente: backend/src/Apps/BackofficeApi/Endpoints/IdentityAccess/AuthEndpoints.cs.
//   REAL-BE · GET /api/v1/backoffice/me → UserAccessView (200) =
//     { userId, username, email, emailVerified, accountStatus, assignments[],
//       isSuperAdmin, hasBackofficeAccess }
//     Fuente: IdentityAccessMeEndpoints.cs + Access/Shared/UserAccessView.cs.
//   NOTA: accessTokenExpiresAt/refreshTokenExpiresAt son DateTimeOffset → ISO string.
//     Se valida con .min(1) (no .datetime()) por tolerancia al formato de serialización.

import {
  type AdminLoginRequest,
  AdminLoginRequestSchema,
} from '@/features/admin/api/contracts/auth-admin.contract';
import { apiClient } from '@shared/api';
import { z } from 'zod';

// TV-758: el login y logout pasan por /api/admin/session (server-side)
// para que tv_admin_sid se emita como cookie HttpOnly infalsificable.
const SESSION_ROUTE = '/api/admin/session';

export const BackofficeAuthSessionResponseSchema = z
  .object({
    userId: z.string().uuid(),
    sessionId: z.string().uuid(),
    accessToken: z.string().min(1),
    accessTokenExpiresAt: z.string().min(1),
    refreshTokenExpiresAt: z.string().min(1),
  })
  .strict();
export type BackofficeAuthSessionResponse = z.infer<typeof BackofficeAuthSessionResponseSchema>;

export const BackofficeAuthErrorResponseSchema = z
  .object({
    errorCode: z.string().min(1),
    errorMessage: z.string().min(1),
  })
  .strict();
export type BackofficeAuthErrorResponse = z.infer<typeof BackofficeAuthErrorResponseSchema>;

export const BackofficeAuthTwoFactorChallengeSchema = z
  .object({
    ok: z.literal(true).optional(),
    requires_2fa: z.literal(true),
    challenge: z.string().min(1),
  })
  .strict();
export type BackofficeAuthTwoFactorChallenge = z.infer<
  typeof BackofficeAuthTwoFactorChallengeSchema
>;

export const BackofficeAuthLoginResponseSchema = z.union([
  BackofficeAuthSessionResponseSchema,
  BackofficeAuthErrorResponseSchema,
  BackofficeAuthTwoFactorChallengeSchema,
]);
export type BackofficeAuthLoginResponse = z.infer<typeof BackofficeAuthLoginResponseSchema>;

export const BackofficeTwoFactorVerifyRequestSchema = z
  .object({
    challenge: z.string().min(8),
    code: z.string().regex(/^\d{6}$/),
  })
  .strict();
export type BackofficeTwoFactorVerifyRequest = z.infer<
  typeof BackofficeTwoFactorVerifyRequestSchema
>;

const BackofficeTwoFactorUserSchema = z
  .object({
    id: z.string().uuid(),
    email: z.string().email(),
    name: z.string().min(1),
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
  .strict();

const BackofficeTwoFactorVerifyErrorSchema = z
  .object({
    ok: z.literal(false),
    code: z.string().min(1),
    message: z.string().min(1),
    retry_after_seconds: z.number().int().nonnegative().optional(),
  })
  .strict();

export const BackofficeTwoFactorVerifyResponseSchema = z.union([
  z
    .object({
      ok: z.literal(true),
      user: BackofficeTwoFactorUserSchema,
    })
    .strict(),
  BackofficeTwoFactorVerifyErrorSchema,
]);
export type BackofficeTwoFactorVerifyResponse = z.infer<
  typeof BackofficeTwoFactorVerifyResponseSchema
>;

const BackofficeRoleAssignmentSchema = z
  .object({
    roleCode: z.string().min(1),
    isVerified: z.boolean(),
    isActive: z.boolean(),
  })
  .passthrough();

export const BackofficeMeResponseSchema = z
  .object({
    userId: z.string().uuid(),
    username: z.string().min(1),
    email: z.string().email(),
    emailVerified: z.boolean(),
    accountStatus: z.string().min(1),
    assignments: z.array(BackofficeRoleAssignmentSchema),
    isSuperAdmin: z.boolean(),
    hasBackofficeAccess: z.boolean(),
  })
  .passthrough();
export type BackofficeMeResponse = z.infer<typeof BackofficeMeResponseSchema>;

export async function backofficeLoginRequest(
  body: AdminLoginRequest,
): Promise<BackofficeAuthLoginResponse> {
  const parsed = AdminLoginRequestSchema.parse(body);
  // TV-758: va por /api/admin/session (same-origin) para que el handler
  // server-side emita tv_admin_sid HttpOnly. Misma forma de respuesta que antes.
  const response = await fetch(SESSION_ROUTE, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed),
  });
  const data = await response.json().catch(() => null);
  return BackofficeAuthLoginResponseSchema.parse(data);
}

export async function backofficeTwoFactorVerifyRequest(
  body: BackofficeTwoFactorVerifyRequest,
): Promise<BackofficeTwoFactorVerifyResponse> {
  const parsed = BackofficeTwoFactorVerifyRequestSchema.parse(body);
  const response = await fetch(SESSION_ROUTE, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed),
  });
  const data = await response.json().catch(() => null);
  return BackofficeTwoFactorVerifyResponseSchema.parse(data);
}

export const BackofficeTwoFactorRecoveryRequestSchema = z
  .object({
    challenge: z.string().min(8),
    recovery_code: z.string().min(8),
  })
  .strict();
export type BackofficeTwoFactorRecoveryRequest = z.infer<
  typeof BackofficeTwoFactorRecoveryRequestSchema
>;

export async function backofficeTwoFactorRecoveryRequest(
  body: BackofficeTwoFactorRecoveryRequest,
): Promise<BackofficeTwoFactorVerifyResponse> {
  const parsed = BackofficeTwoFactorRecoveryRequestSchema.parse(body);
  const response = await fetch(SESSION_ROUTE, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed),
  });
  const data = await response.json().catch(() => null);
  return BackofficeTwoFactorVerifyResponseSchema.parse(data);
}
export async function backofficeMeRequest(): Promise<BackofficeMeResponse> {
  const response = await apiClient.get('backoffice/me', { throwHttpErrors: false }).json();
  return BackofficeMeResponseSchema.parse(response);
}

export async function backofficeLogoutRequest(): Promise<void> {
  // TV-758: DELETE /api/admin/session expira tv_admin_sid HttpOnly + proxea logout al BE.
  // clearAccessToken() lo llama el callsite (session-store.ts o login-form.tsx).
  await fetch(SESSION_ROUTE, {
    method: 'DELETE',
    credentials: 'include',
  }).catch(() => undefined);
}
export const BackofficeSsoStartRequestSchema = z
  .object({
    provider: z.enum(['google', 'apple', 'microsoft', 'facebook']),
    returnTo: z.string().url(),
  })
  .strict();
export type BackofficeSsoStartRequest = z.infer<typeof BackofficeSsoStartRequestSchema>;
export const BackofficeSsoStartResponseSchema = z
  .object({ redirectUrl: z.string().url(), state: z.string().min(1) })
  .strict();
export type BackofficeSsoStartResponse = z.infer<typeof BackofficeSsoStartResponseSchema>;
export async function backofficeSsoStartRequest(
  body: BackofficeSsoStartRequest,
): Promise<BackofficeSsoStartResponse> {
  const parsed = BackofficeSsoStartRequestSchema.parse(body);
  const response = await apiClient.post('backoffice/auth/sso/start', {
    json: parsed,
    throwHttpErrors: false,
  });
  const payload = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) throw new Error('No hemos podido iniciar el acceso externo.');
  return BackofficeSsoStartResponseSchema.parse(payload);
}
export const BackofficeSsoCallbackRequestSchema = z
  .object({
    provider: z.literal('google'),
    code: z.string().min(4),
    state: z.string().min(4),
    intent: z.literal('login'),
  })
  .strict();
export type BackofficeSsoCallbackRequest = z.infer<typeof BackofficeSsoCallbackRequestSchema>;

export const BackofficeSsoCallbackResponseSchema = z.union([
  BackofficeAuthSessionResponseSchema,
  BackofficeAuthErrorResponseSchema,
  BackofficeAuthTwoFactorChallengeSchema,
]);
export type BackofficeSsoCallbackResponse = z.infer<typeof BackofficeSsoCallbackResponseSchema>;

export async function backofficeSsoCallbackRequest(
  body: BackofficeSsoCallbackRequest,
): Promise<BackofficeSsoCallbackResponse> {
  const parsed = BackofficeSsoCallbackRequestSchema.parse(body);
  const response = await fetch('/api/admin/session', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed),
  });
  const payload = (await response.json().catch(() => null)) as unknown;
  return BackofficeSsoCallbackResponseSchema.parse(payload);
}
export const BackofficePasswordRecoveryRequestSchema = z
  .object({
    email: z.string().email(),
  })
  .strict();
export type BackofficePasswordRecoveryRequest = z.infer<
  typeof BackofficePasswordRecoveryRequestSchema
>;

const BackofficePasswordRecoverySuccessSchema = z.union([
  z
    .object({
      success: z.literal(true),
    })
    .strict(),
  z
    .object({
      sent: z.literal(true),
      cooldownSeconds: z.number().int().positive(),
      verificationToken: z.string().min(1).optional(),
    })
    .strict(),
]);

export const BackofficePasswordRecoveryResponseSchema = BackofficePasswordRecoverySuccessSchema;
export type BackofficePasswordRecoveryResponse = z.infer<
  typeof BackofficePasswordRecoveryResponseSchema
>;

export async function backofficePasswordRecoveryRequest(
  body: BackofficePasswordRecoveryRequest,
): Promise<BackofficePasswordRecoveryResponse> {
  const parsed = BackofficePasswordRecoveryRequestSchema.parse(body);
  const response = await apiClient.post('backoffice/auth/recovery/request', {
    json: parsed,
    throwHttpErrors: false,
  });

  const data = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    throw new Error('No hemos podido procesar la solicitud. Inténtalo de nuevo.');
  }

  return BackofficePasswordRecoveryResponseSchema.parse(data);
}
export const BackofficeRecoveryVerifyRequestSchema = z
  .object({
    token: z.string().min(1),
  })
  .strict();
export type BackofficeRecoveryVerifyRequest = z.infer<typeof BackofficeRecoveryVerifyRequestSchema>;

const BackofficeRecoveryVerifySuccessSchema = z
  .object({
    valid: z.literal(true),
    email: z.string().email(),
  })
  .strict();

const BackofficeRecoveryVerifyErrorSchema = z
  .object({
    valid: z.literal(false),
    errorCode: z.enum(['reset_token_invalid', 'reset_token_expired']),
    errorMessage: z.string().min(1),
  })
  .strict();

export const BackofficeRecoveryVerifyResponseSchema = z.union([
  BackofficeRecoveryVerifySuccessSchema,
  BackofficeRecoveryVerifyErrorSchema,
]);
export type BackofficeRecoveryVerifyResponse = z.infer<
  typeof BackofficeRecoveryVerifyResponseSchema
>;

export async function backofficeRecoveryVerifyRequest(
  body: BackofficeRecoveryVerifyRequest,
): Promise<BackofficeRecoveryVerifyResponse> {
  const parsed = BackofficeRecoveryVerifyRequestSchema.parse(body);
  const response = await apiClient.post('backoffice/auth/recovery/verify', {
    json: parsed,
    throwHttpErrors: false,
  });

  const payload = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    return BackofficeRecoveryVerifyErrorSchema.parse({
      valid: false,
      errorCode: 'reset_token_invalid',
      errorMessage: 'La clave temporal no es valida.',
    });
  }

  return BackofficeRecoveryVerifyResponseSchema.parse(payload);
}

export const BackofficeRecoveryConfirmRequestSchema = z
  .object({
    token: z.string().min(1),
    newPassword: z.string().min(1),
  })
  .strict();
export type BackofficeRecoveryConfirmRequest = z.infer<
  typeof BackofficeRecoveryConfirmRequestSchema
>;

const BackofficeRecoveryConfirmSuccessSchema = z
  .object({
    success: z.literal(true),
  })
  .strict();

const BackofficeRecoveryConfirmErrorSchema = z
  .object({
    ok: z.literal(false),
    errorCode: z.string().min(1),
    errorMessage: z.string().min(1),
  })
  .strict();

export const BackofficeRecoveryConfirmResponseSchema = z.union([
  BackofficeRecoveryConfirmSuccessSchema,
  BackofficeRecoveryConfirmErrorSchema,
]);
export type BackofficeRecoveryConfirmResponse = z.infer<
  typeof BackofficeRecoveryConfirmResponseSchema
>;

export async function backofficeRecoveryConfirmRequest(
  body: BackofficeRecoveryConfirmRequest,
): Promise<BackofficeRecoveryConfirmResponse> {
  const parsed = BackofficeRecoveryConfirmRequestSchema.parse(body);
  const response = await apiClient.post('backoffice/auth/recovery/confirm', {
    json: {
      token: parsed.token,
      newPassword: parsed.newPassword,
    },
    throwHttpErrors: false,
  });

  const payload = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    return BackofficeRecoveryConfirmErrorSchema.parse({
      ok: false,
      errorCode: 'reset_token_invalid',
      errorMessage: 'La clave temporal no es valida.',
    });
  }

  return BackofficeRecoveryConfirmResponseSchema.parse(payload);
}

export function formatLockoutMessage(retryAfterSeconds: number | undefined): string {
  if (!retryAfterSeconds || retryAfterSeconds <= 0) {
    return 'Cuenta bloqueada temporalmente.';
  }
  const minutes = Math.ceil(retryAfterSeconds / 60);
  return `Cuenta bloqueada. Reintenta en ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}.`;
}
