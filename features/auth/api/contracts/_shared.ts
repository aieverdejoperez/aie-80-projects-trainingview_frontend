// Esquemas y helpers compartidos del feature auth.
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { z } from 'zod';

import type { NormalizedApiError } from '@/lib/api/api-error';

// ═══════════════════════════════════════════════════════════════════════════
// User roles canónicos TV
// ═══════════════════════════════════════════════════════════════════════════
export const UserRoleSchema = z.enum([
  'atleta',
  'coach',
  'health_professional',
  'org_admin',
  'business_owner',
  'event_manager',
  'marketing_manager',
  'hr_recruiter',
  'distributor',
  'advertiser',
  'platform_admin',
]);
export type UserRole = z.infer<typeof UserRoleSchema>;

// ═══════════════════════════════════════════════════════════════════════════
// Current user (auth/me) — backend + legacy schemas unidas con transform.
// ═══════════════════════════════════════════════════════════════════════════
const AuthCurrentUserResponseRawSchema = z
  .object({
    id: z.string().uuid().optional(),
    userId: z.string().uuid().optional(),
    username: z.string().min(1).optional(),
    email: z.string().email(),
    role: UserRoleSchema.optional(),
    avatar_url: z.string().url().nullable().optional(),
    // Legacy compatibility while the backend/mocks converge on username.
    display_name: z.string().optional(),
  })
  .passthrough();

export const AuthCurrentUserResponseSchema = AuthCurrentUserResponseRawSchema.transform(
  (response) => {
    const id = response.id ?? response.userId;
    if (!id) {
      throw new Error('Invalid current user response');
    }

    return {
      id,
      username: response.username,
      email: response.email,
      role: response.role,
      avatar_url: response.avatar_url ?? null,
      display_name: response.display_name,
    };
  },
);
export type AuthCurrentUser = z.infer<typeof AuthCurrentUserResponseSchema>;

// ═══════════════════════════════════════════════════════════════════════════
// Token + session envelope — usado por login + sso + verify-email + 2FA.
// ═══════════════════════════════════════════════════════════════════════════
export const AuthTokenSchema = z.object({
  access: z.string(),
  refresh: z.string(),
  expires_at: z.string().datetime(),
});
export type AuthToken = z.infer<typeof AuthTokenSchema>;

export const AuthSessionEnvelopeSchema = z
  .object({
    userId: z.string().uuid().optional(),
    sessionId: z.string().uuid().optional(),
    accessToken: z.string().min(1).optional(),
    accessTokenExpiresAt: z.string().min(1).optional(),
    refreshTokenExpiresAt: z.string().min(1).optional(),
    emailVerificationToken: z.string().nullable().optional(),
    passwordResetToken: z.string().nullable().optional(),
    // Legacy mock compatibility.
    user: AuthCurrentUserResponseSchema.optional(),
    token: AuthTokenSchema.optional(),
    requires_2fa: z.boolean().optional(),
  })
  .passthrough();

export type AuthSessionEnvelope = z.infer<typeof AuthSessionEnvelopeSchema>;

// Alias legacy mantenido para compat.
export const AuthLoginTokenEnvelopeSchema = AuthSessionEnvelopeSchema;

export type AuthLoginResponse = {
  user_id: string;
  session_id: string | null;
  access_token: string;
  access_token_expires_at: string;
  refresh_token_expires_at: string;
  email_verification_token: string | null;
  password_reset_token: string | null;
  requires_2fa: boolean;
  challenge_token: string | null;
  user: AuthCurrentUser | null;
  token: AuthToken | null;
};

function normalizeDateTime(value: string | undefined): string {
  if (!value) {
    throw new Error('Invalid login response');
  }

  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }

  return value;
}

export function normalizeSessionEnvelope(response: AuthSessionEnvelope): AuthLoginResponse {
  if (response.user && response.token) {
    return {
      user_id: response.user.id,
      session_id:
        response.sessionId ??
        ((response as Record<string, unknown>).session_id as string | null) ??
        null,
      access_token: response.token.access,
      access_token_expires_at: normalizeDateTime(response.token.expires_at),
      refresh_token_expires_at: normalizeDateTime(response.token.expires_at),
      email_verification_token: null,
      password_reset_token: null,
      requires_2fa: response.requires_2fa ?? false,
      challenge_token: response.requires_2fa ? response.token.access : null,
      user: response.user,
      token: response.token,
    };
  }

  const user_id =
    response.userId ?? ((response as Record<string, unknown>).user_id as string | undefined);
  const access_token =
    response.accessToken ??
    ((response as Record<string, unknown>).access_token as string | undefined);
  const access_token_expires_at =
    response.accessTokenExpiresAt ??
    ((response as Record<string, unknown>).access_token_expires_at as string | undefined);
  const refresh_token_expires_at =
    response.refreshTokenExpiresAt ??
    ((response as Record<string, unknown>).refresh_token_expires_at as string | undefined);

  if (!user_id || !access_token || !access_token_expires_at || !refresh_token_expires_at) {
    throw new Error('Invalid login response');
  }

  return {
    user_id,
    session_id:
      response.sessionId ??
      ((response as Record<string, unknown>).session_id as string | null) ??
      null,
    access_token,
    access_token_expires_at: normalizeDateTime(access_token_expires_at),
    refresh_token_expires_at: normalizeDateTime(refresh_token_expires_at),
    email_verification_token:
      response.emailVerificationToken ??
      ((response as Record<string, unknown>).email_verification_token as string | null) ??
      null,
    password_reset_token:
      response.passwordResetToken ??
      ((response as Record<string, unknown>).password_reset_token as string | null) ??
      null,
    requires_2fa: response.requires_2fa ?? false,
    challenge_token: response.requires_2fa ? access_token : null,
    user: response.user ?? null,
    token: response.token ?? null,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// Anti-enumeration error body. Backend MUST use this exact shape para errores
// de credenciales para no filtrar existencia de cuenta.
// ═══════════════════════════════════════════════════════════════════════════
export const AuthErrorSchema = z.object({
  error: z.enum([
    'invalid_credentials',
    'account_blocked',
    'account_suspended',
    'too_many_attempts',
    'captcha_required',
    'invalid_token',
    'token_expired',
    'invalid_recovery_secret',
    'email_already_registered',
    'password_invalid',
    'duplicate_email',
    'duplicate_username',
    'terms_required',
    'username_required',
    'invalid_code',
    'code_expired',
    'cooldown_active',
    'oauth_failed',
  ]),
  message: z.string().optional(),
  retry_after_seconds: z.number().int().nonnegative().optional(),
});
export type AuthError = z.infer<typeof AuthErrorSchema>;

export type AuthApiError = NormalizedApiError;

// ═══════════════════════════════════════════════════════════════════════════
// AuthInitialIntent — segmento elegido en R002.C001 (login) o R001.C006 (register).
// RN-A-000 §6: TODOS nacen athlete; intent solo guía onboarding sugerido.
// ═══════════════════════════════════════════════════════════════════════════
export const AuthInitialIntentSchema = z.enum(['athlete', 'pro', 'business']);
export type AuthInitialIntent = z.infer<typeof AuthInitialIntentSchema>;
