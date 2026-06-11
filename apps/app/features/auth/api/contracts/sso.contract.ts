// API contract — SSO completo (start + callback + complete).
// Google / Apple / Microsoft / Facebook.
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.
// Agrupa los 3 endpoints SSO en un solo archivo porque comparten enums y
// el flujo es una secuencia única (start → callback → complete).

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import { AuthCurrentUserResponseSchema, AuthInitialIntentSchema, AuthTokenSchema } from './_shared';

// ─── SHARED SSO TYPES ──────────────────────────────────────────────
export const AuthSsoProviderSchema = z.enum(['google', 'apple', 'microsoft', 'facebook']);
export type AuthSsoProvider = z.infer<typeof AuthSsoProviderSchema>;

export const AuthSsoProviderProfileSchema = z.object({
  provider: AuthSsoProviderSchema,
  email: z.string().email(),
  email_verified: z.boolean(),
  full_name: z.string().nullable(),
  avatar_url: z.string().url().nullable(),
});
export type AuthSsoProviderProfile = z.infer<typeof AuthSsoProviderProfileSchema>;

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/sso/start (R01.C04, R01.C09)
// Devuelve la URL OAuth de redirect — el cliente la abre.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthSsoStartRequestSchema = z.object({
  provider: AuthSsoProviderSchema,
  intent: z.enum(['login', 'register']),
  initial_intent: AuthInitialIntentSchema.optional(),
  return_to: z.string().optional(),
});
export type AuthSsoStartRequest = z.infer<typeof AuthSsoStartRequestSchema>;

export const AuthSsoStartResponseSchema = z.object({
  // Acepta absolute (OAuth provider URL en prod) o relative (`/register/sso?...` mock dev).
  redirect_url: z.string().min(1),
  state: z.string(),
});
export type AuthSsoStartResponse = z.infer<typeof AuthSsoStartResponseSchema>;

export async function ssoStartRequest(body: AuthSsoStartRequest): Promise<AuthSsoStartResponse> {
  const parsed = AuthSsoStartRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/sso/start', { json: parsed }).json();
    return AuthSsoStartResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/sso/callback (R002.C009)
// Backend exchanges OAuth `code` por tokens + obtiene perfil del provider.
// Decide si user existe (auto-login) o es nuevo (needs_completion).
// Anti-enum: misma latencia para ambos paths.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthSsoCallbackRequestSchema = z.object({
  provider: AuthSsoProviderSchema,
  code: z.string().min(4),
  state: z.string().min(4),
  /** Diferencia paths del backend: 'login' devuelve `no_account` si email no existe;
   *  'register' devuelve `needs_completion` para crear cuenta. Default: 'register'. */
  intent: z.enum(['login', 'register']).default('register'),
  initial_intent: AuthInitialIntentSchema.optional(),
});
export type AuthSsoCallbackRequest = z.infer<typeof AuthSsoCallbackRequestSchema>;

export const AuthSsoCallbackResponseSchema = z.discriminatedUnion('status', [
  // Existing user — sesión iniciada inmediatamente.
  z.object({
    status: z.literal('logged_in'),
    user: AuthCurrentUserResponseSchema,
    token: AuthTokenSchema,
    sessionId: z.string().uuid().optional(),
    session_id: z.string().uuid().optional(),
    accessToken: z.string().min(1).optional(),
    access_token: z.string().min(1).optional(),
    accessTokenExpiresAt: z.string().min(1).optional(),
    access_token_expires_at: z.string().min(1).optional(),
    refreshTokenExpiresAt: z.string().min(1).optional(),
    refresh_token_expires_at: z.string().min(1).optional(),
    requires_2fa: z.boolean(),
    // H4 (TV-673): token de challenge 2FA dedicado (single-use, TTL corto). El flujo
    // 2FA debe usar ESTO, nunca el access token (que NO debe ir por la URL). El backend
    // SSO debe poblarlo cuando requires_2fa=true (TV-679).
    challenge_token: z.string().min(1).optional(),
  }),
  // Nuevo user para registro — necesita completar T&C, intent, etc.
  z.object({
    status: z.literal('needs_completion'),
    /** Token de un solo uso para hacer commit del registro (TTL 10min). */
    signup_token: z.string().min(10),
    provider_profile: AuthSsoProviderProfileSchema,
  }),
  // intent=login pero no hay cuenta con ese email del provider → ofrecer registro.
  z.object({
    status: z.literal('no_account'),
    signup_token: z.string().min(10),
    provider_profile: AuthSsoProviderProfileSchema,
  }),
  // El email del provider ya existe con otro método (password) → ofrecer vincular
  // (Figma 9397:119). NO es error destructivo: el usuario mantiene su cuenta.
  z.object({
    status: z.literal('email_conflict'),
    provider_profile: AuthSsoProviderProfileSchema,
    // Token de un solo uso para confirmar la vinculación (TTL corto). El FE lo
    // reenvía a /auth/sso/link; nunca se expone por la URL.
    link_token: z.string().min(10),
  }),
  z.object({
    status: z.literal('error'),
    // access_cancelled = cerró el popup del proveedor (Figma 9397:164, recuperable).
    // permissions_denied = rechazó los scopes nombre/email (Figma 9397:209).
    reason: z.enum([
      'oauth_failed',
      'state_mismatch',
      'token_expired',
      'provider_unavailable',
      'access_cancelled',
      'permissions_denied',
    ]),
  }),
]);
export type AuthSsoCallbackResponse = z.infer<typeof AuthSsoCallbackResponseSchema>;

export async function ssoCallbackRequest(
  body: AuthSsoCallbackRequest,
): Promise<AuthSsoCallbackResponse> {
  const parsed = AuthSsoCallbackRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/sso/callback', { json: parsed }).json();
    return AuthSsoCallbackResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/sso/complete (R002.C009 — finalizar registro tras SSO)
// Cliente envía signup_token + datos faltantes (T&C, intent, opc. promo).
// Backend crea user + user_role_assignments(athlete) + cookie sesión.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthSsoCompleteRequestSchema = z.object({
  signup_token: z.string().min(10),
  username: z.string().trim().min(3).max(40),
  // Nombre completo editable (prefill desde el provider). Paso 1 SSO espejo del registro normal.
  full_name: z.string().trim().min(2).max(80).optional(),
  initial_intent: AuthInitialIntentSchema.optional(),
  accepted_terms: z.literal(true),
  accepted_privacy: z.literal(true),
  marketing_opt_in: z.boolean().default(false),
  coupon_code: z.string().trim().max(40).optional(),
  license_code: z.string().trim().max(40).optional(),
  locale: z.string().min(2).max(8).optional(),
});
export type AuthSsoCompleteRequest = z.infer<typeof AuthSsoCompleteRequestSchema>;

export const AuthSsoCompleteResponseSchema = z.object({
  user: AuthCurrentUserResponseSchema,
  token: AuthTokenSchema,
  sessionId: z.string().uuid().optional(),
  session_id: z.string().uuid().optional(),
  accessToken: z.string().min(1).optional(),
  access_token: z.string().min(1).optional(),
  accessTokenExpiresAt: z.string().min(1).optional(),
  access_token_expires_at: z.string().min(1).optional(),
  refreshTokenExpiresAt: z.string().min(1).optional(),
  refresh_token_expires_at: z.string().min(1).optional(),
  requires_2fa: z.boolean(),
  // H4 (TV-673): challenge 2FA dedicado; el 2FA lo usa en vez del access token. BE: TV-679.
  challenge_token: z.string().min(1).optional(),
});
export type AuthSsoCompleteResponse = z.infer<typeof AuthSsoCompleteResponseSchema>;

export async function ssoCompleteRequest(
  body: AuthSsoCompleteRequest,
): Promise<AuthSsoCompleteResponse> {
  const parsed = AuthSsoCompleteRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/sso/complete', { json: parsed }).json();
    return AuthSsoCompleteResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// POST /auth/sso/link (Figma 9397:119 → 9397:249)
// El email del provider ya tenía cuenta (password): el usuario confirma vincular
// el provider a esa cuenta. Backend valida link_token y devuelve sesión iniciada.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthSsoLinkRequestSchema = z.object({
  provider: AuthSsoProviderSchema,
  link_token: z.string().min(10),
});
export type AuthSsoLinkRequest = z.infer<typeof AuthSsoLinkRequestSchema>;

// Reusa la forma de sesión del callback (logged_in) — misma sesión, ya vinculada.
export const AuthSsoLinkResponseSchema = z.object({
  user: AuthCurrentUserResponseSchema,
  token: AuthTokenSchema,
  sessionId: z.string().uuid().optional(),
  session_id: z.string().uuid().optional(),
  accessToken: z.string().min(1).optional(),
  access_token: z.string().min(1).optional(),
  requires_2fa: z.boolean().default(false),
  challenge_token: z.string().min(1).optional(),
});
export type AuthSsoLinkResponse = z.infer<typeof AuthSsoLinkResponseSchema>;

export async function ssoLinkRequest(body: AuthSsoLinkRequest): Promise<AuthSsoLinkResponse> {
  const parsed = AuthSsoLinkRequestSchema.parse(body);
  try {
    const response = await apiClient.post('auth/sso/link', { json: parsed }).json();
    return AuthSsoLinkResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
