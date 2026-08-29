// Esquemas y helpers compartidos del feature auth.
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { z } from 'zod';

import type { NormalizedApiError } from '@/lib/api/api-error';

// ═══════════════════════════════════════════════════════════════════════════
// User roles canónicos TV
// ═══════════════════════════════════════════════════════════════════════════
export const UserRoleSchema = z.enum([
  // Backend actual en auth devuelve `athlete`; mantenemos compatibilidad con
  // la nomenclatura legacy en castellano para mocks y respuestas antiguas.
  'athlete',
  'atleta',
  'coach',
  'health_professional',
  'org_admin',
  'business_owner',
  'platform_admin',
  // Alias legacy/compatibilidad de antiguos payloads y mocks.
  'health',
  'org',
  'business',
  'event_manager',
  'marketing_manager',
  'hr_recruiter',
  'distributor',
  'advertiser',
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
    avatarUrl: z.string().url().nullable().optional(),
    // Legacy compatibility while the backend/mocks converge on username.
    display_name: z.string().optional(),
    displayName: z.string().optional(),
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
      avatar_url: response.avatar_url ?? response.avatarUrl ?? null,
      display_name: response.display_name ?? response.displayName,
    };
  },
);
export type AuthCurrentUser = z.infer<typeof AuthCurrentUserResponseSchema>;

// ═══════════════════════════════════════════════════════════════════════════
// Token + session envelope — usado por login + sso + verify-email + 2FA.
// ═══════════════════════════════════════════════════════════════════════════
const AuthTokenResponseSchema = z
  .object({
    access: z.string(),
    refresh: z.string(),
    expires_at: z.string().datetime({ offset: true }).optional(),
    expiresAt: z.string().datetime({ offset: true }).optional(),
  })
  .passthrough();

export const AuthTokenSchema = AuthTokenResponseSchema.transform((token) => ({
  access: token.access,
  refresh: token.refresh,
  expires_at: token.expires_at ?? token.expiresAt ?? '',
}));
export type AuthToken = z.infer<typeof AuthTokenSchema>;

// ─── Sesión: el contrato canónico del backend (AuthSessionResponse) ─────────
// Fuente de verdad: backend/src/apps/webApi/Endpoints/IdentityAccess/AuthEndpoints.cs
// (record AuthSessionResponse). 5 campos, TODOS requeridos, camelCase. El
// refreshToken va en cookie httpOnly, NO en el body. STRICT por diseño: si el
// backend omite un campo, el parse falla ruidoso (objetivo del endurecimiento,
// ver docs/audits/CONTRACT_AUDIT_2026-06-03.md).
export const AuthSessionResponseSchema = z.object({
  userId: z.string().uuid(),
  sessionId: z.string().uuid(),
  accessToken: z.string().min(1),
  // { offset: true }: el backend .NET serializa DateTimeOffset con offset
  // (ej "...+00:00"), no solo "Z". Sin esto, el login real fallaría el parse.
  accessTokenExpiresAt: z.string().datetime({ offset: true }),
  refreshTokenExpiresAt: z.string().datetime({ offset: true }),
});
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

// Reto 2FA. El backend real de `auth/login` ya puede devolver este envelope
// cuando el usuario requiere verificación en dos pasos; el mock MSW lo usa
// también para desarrollo offline.
export const AuthTwoFaChallengeSchema = z.object({
  requires2fa: z.literal(true),
  challengeToken: z.string().min(1),
});
export type AuthTwoFaChallenge = z.infer<typeof AuthTwoFaChallengeSchema>;

// Tipo de salida estable que consumen containers/queries (snake_case). Se
// mantiene para no romper consumidores; el backend de login no devuelve user/
// token/verification tokens (esos llegan por /auth/me u otros flujos).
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

// Respuesta de login: sesión válida (strict) o reto 2FA, normalizada al tipo de
// salida. Reemplaza el normalize laxo que toleraba 3 formatos (camelCase +
// legacy user/token + snake_case por casts).
export const AuthLoginResponseSchema = z
  .union([AuthSessionResponseSchema, AuthTwoFaChallengeSchema])
  .transform((data): AuthLoginResponse => {
    if ('requires2fa' in data) {
      return {
        user_id: '',
        session_id: null,
        access_token: '',
        access_token_expires_at: '',
        refresh_token_expires_at: '',
        email_verification_token: null,
        password_reset_token: null,
        requires_2fa: true,
        challenge_token: data.challengeToken,
        user: null,
        token: null,
      };
    }
    return {
      user_id: data.userId,
      session_id: data.sessionId,
      access_token: data.accessToken,
      access_token_expires_at: data.accessTokenExpiresAt,
      refresh_token_expires_at: data.refreshTokenExpiresAt,
      email_verification_token: null,
      password_reset_token: null,
      requires_2fa: false,
      challenge_token: null,
      user: null,
      token: null,
    };
  });

// Aliases legacy mantenidos para los imports existentes (login/verify-email).
export const AuthSessionEnvelopeSchema = AuthLoginResponseSchema;
export const AuthLoginTokenEnvelopeSchema = AuthLoginResponseSchema;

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
