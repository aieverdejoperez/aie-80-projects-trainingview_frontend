// API contract: Auth — Complete surface for Fase 1 (R01).
// Doctrine (Audio 1): components DO NOT embed mocks. They call these functions;
// MSW intercepts at network level and resolves against typed JSON fixtures.
//
// Fase 0: login, logout, current-user.
// Fase 1 extends with: magic-link, SSO, register, email-verify, password-recovery, 2FA.
//
// Traceability — each API has an ID matching registry.json.

import { z } from 'zod';
import { apiClient } from '../client';

// ═══════════════════════════════════════════════════════════════════════════
// SHARED DTOs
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

export const AuthCurrentUserResponseSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  display_name: z.string(),
  role: UserRoleSchema,
  avatar_url: z.string().url().nullable(),
});
export type AuthCurrentUser = z.infer<typeof AuthCurrentUserResponseSchema>;

export const AuthTokenSchema = z.object({
  access: z.string(),
  refresh: z.string(),
  expires_at: z.string().datetime(),
});
export type AuthToken = z.infer<typeof AuthTokenSchema>;

// Generic anti-enumeration error body. Backend MUST use this exact shape
// for credential-related errors to avoid leaking account existence.
export const AuthErrorSchema = z.object({
  error: z.enum([
    'invalid_credentials',
    'account_blocked',
    'account_suspended',
    'too_many_attempts',
    'captcha_required',
    'invalid_token',
    'token_expired',
    'email_already_registered',
    'invalid_code',
    'code_expired',
    'cooldown_active',
    'oauth_failed',
  ]),
  message: z.string().optional(),
  retry_after_seconds: z.number().int().nonnegative().optional(),
});
export type AuthError = z.infer<typeof AuthErrorSchema>;

// ═══════════════════════════════════════════════════════════════════════════
// AuthInitialIntent — segmento elegido en R002.C001 (login) o R001.C006 (register).
// Backend lo persiste en `users.initial_intent`. RN-A-000 §6: TODOS nacen athlete;
// intent solo guía onboarding sugerido. Declarado aquí porque lo usan login + sso.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthInitialIntentSchema = z.enum(['athlete', 'pro', 'business']);
export type AuthInitialIntent = z.infer<typeof AuthInitialIntentSchema>;

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-login  (R002.C001 default + R002.C002 error states)
// ═══════════════════════════════════════════════════════════════════════════

export const AuthLoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  remember: z.boolean().default(false),
  initial_intent: AuthInitialIntentSchema.optional(),
});
export type AuthLoginRequest = z.infer<typeof AuthLoginRequestSchema>;

export const AuthLoginResponseSchema = z.object({
  user: AuthCurrentUserResponseSchema,
  token: AuthTokenSchema,
  requires_2fa: z.boolean(),
});
export type AuthLoginResponse = z.infer<typeof AuthLoginResponseSchema>;

export async function loginRequest(body: AuthLoginRequest): Promise<AuthLoginResponse> {
  const parsed = AuthLoginRequestSchema.parse(body);
  const response = await apiClient.post('auth/login', { json: parsed }).json();
  return AuthLoginResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-logout  (R06, R07)
// ═══════════════════════════════════════════════════════════════════════════

export async function logoutRequest(): Promise<void> {
  await apiClient.post('auth/logout');
}

// ═══════════════════════════════════════════════════════════════════════════
// API-GET-auth-current-user  (R07 and any protected route)
// ═══════════════════════════════════════════════════════════════════════════

export async function currentUserRequest(): Promise<AuthCurrentUser> {
  const response = await apiClient.get('auth/me').json();
  return AuthCurrentUserResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-magic-link  (R01.C03)
// ═══════════════════════════════════════════════════════════════════════════

export const AuthMagicLinkRequestSchema = z.object({
  email: z.string().email(),
});
export type AuthMagicLinkRequest = z.infer<typeof AuthMagicLinkRequestSchema>;

export const AuthMagicLinkResponseSchema = z.object({
  sent: z.literal(true),
  // Backend MUST return same response whether email exists or not (anti-enum).
  expires_at: z.string().datetime(),
  cooldown_seconds: z.number().int().positive(),
});
export type AuthMagicLinkResponse = z.infer<typeof AuthMagicLinkResponseSchema>;

export async function magicLinkRequest(body: AuthMagicLinkRequest): Promise<AuthMagicLinkResponse> {
  const parsed = AuthMagicLinkRequestSchema.parse(body);
  const response = await apiClient.post('auth/magic-link', { json: parsed }).json();
  return AuthMagicLinkResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-sso-start  (R01.C04, R01.C09)
// Returns the OAuth redirect URL. Client performs the redirect.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthSsoProviderSchema = z.enum(['google', 'apple', 'microsoft']);
export type AuthSsoProvider = z.infer<typeof AuthSsoProviderSchema>;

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
  const response = await apiClient.post('auth/sso/start', { json: parsed }).json();
  return AuthSsoStartResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-sso-callback  (R002.C009 SSO callback handshake)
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

export const AuthSsoProviderProfileSchema = z.object({
  provider: AuthSsoProviderSchema,
  email: z.string().email(),
  email_verified: z.boolean(),
  full_name: z.string().nullable(),
  avatar_url: z.string().url().nullable(),
});
export type AuthSsoProviderProfile = z.infer<typeof AuthSsoProviderProfileSchema>;

export const AuthSsoCallbackResponseSchema = z.discriminatedUnion('status', [
  // Existing user — sesión iniciada inmediatamente. (intent=login OK · intent=register auto-link)
  z.object({
    status: z.literal('logged_in'),
    user: AuthCurrentUserResponseSchema,
    token: AuthTokenSchema,
    requires_2fa: z.boolean(),
  }),
  // Nuevo user para registro — necesita completar T&C, intent, etc. (intent=register only)
  z.object({
    status: z.literal('needs_completion'),
    /** Token de un solo uso para hacer commit del registro (TTL 10min). */
    signup_token: z.string().min(10),
    provider_profile: AuthSsoProviderProfileSchema,
  }),
  // intent=login pero no hay cuenta con ese email del provider → ofrecer registro.
  // El signup_token permite saltar al flujo de registro sin re-autenticar con el provider.
  z.object({
    status: z.literal('no_account'),
    signup_token: z.string().min(10),
    provider_profile: AuthSsoProviderProfileSchema,
  }),
  z.object({
    status: z.literal('error'),
    reason: z.enum(['oauth_failed', 'state_mismatch', 'token_expired', 'provider_unavailable']),
  }),
]);
export type AuthSsoCallbackResponse = z.infer<typeof AuthSsoCallbackResponseSchema>;

export async function ssoCallbackRequest(
  body: AuthSsoCallbackRequest,
): Promise<AuthSsoCallbackResponse> {
  const parsed = AuthSsoCallbackRequestSchema.parse(body);
  const response = await apiClient.post('auth/sso/callback', { json: parsed }).json();
  return AuthSsoCallbackResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-sso-complete  (R002.C009 — finalizar registro tras SSO)
// Cliente envía signup_token + datos faltantes (T&C, intent, opc. promo).
// Backend crea user + user_role_assignments(athlete) + cookie sesión.
// ═══════════════════════════════════════════════════════════════════════════

export const AuthSsoCompleteRequestSchema = z.object({
  signup_token: z.string().min(10),
  full_name: z.string().trim().min(2).max(80),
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
  requires_2fa: z.boolean(),
});
export type AuthSsoCompleteResponse = z.infer<typeof AuthSsoCompleteResponseSchema>;

export async function ssoCompleteRequest(
  body: AuthSsoCompleteRequest,
): Promise<AuthSsoCompleteResponse> {
  const parsed = AuthSsoCompleteRequestSchema.parse(body);
  const response = await apiClient.post('auth/sso/complete', { json: parsed }).json();
  return AuthSsoCompleteResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-register  (R01.C07)
// ═══════════════════════════════════════════════════════════════════════════

// RN-A-000 (CLAUDE.md §6): TODOS los usuarios nacen athlete; `initial_intent` guía
// onboarding pero NO cambia rol. `role` legacy se acepta para retrocompat pero el
// servidor lo ignora — siempre crea user_role_assignments(role='athlete').
// Upgrades a coach/health_pro/org_owner/business_owner = post-registro vía Settings.
export const AuthRegisterRequestSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8).max(128),
    password_confirm: z.string().min(8).max(128),
    full_name: z.string().trim().min(2).max(80).optional(),
    initial_intent: AuthInitialIntentSchema.optional(),
    /** @deprecated — RN-A-000: backend ignora este campo, todos nacen athlete. */
    role: UserRoleSchema.optional(),
    accepted_terms: z.literal(true),
    accepted_privacy: z.literal(true),
    marketing_opt_in: z.boolean().default(false),
    coupon_code: z.string().trim().max(40).optional(),
    license_code: z.string().trim().max(40).optional(),
    locale: z.string().min(2).max(8).optional(),
  })
  .refine((data) => data.password === data.password_confirm, {
    message: 'passwords_do_not_match',
    path: ['password_confirm'],
  });
export type AuthRegisterRequest = z.infer<typeof AuthRegisterRequestSchema>;

export const AuthRegisterResponseSchema = z.object({
  // No token here — user must verify email first.
  user_id: z.string().uuid(),
  email: z.string().email(),
  verification_required: z.literal(true),
  verification_expires_at: z.string().datetime(),
});
export type AuthRegisterResponse = z.infer<typeof AuthRegisterResponseSchema>;

export async function registerRequest(body: AuthRegisterRequest): Promise<AuthRegisterResponse> {
  const parsed = AuthRegisterRequestSchema.parse(body);
  const response = await apiClient.post('auth/register', { json: parsed }).json();
  return AuthRegisterResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-validate-promo  (R002.C006 register form — cupón/licencia)
// Validación inline: cupón aplica descuento al primer periodo · licencia
// desbloquea SKU específico (free/club/center). Anti-enum: misma respuesta
// para códigos no existentes / expirados (`{ valid: false, reason: ... }`).
// ═══════════════════════════════════════════════════════════════════════════

export const AuthPromoTypeSchema = z.enum(['coupon', 'license']);
export type AuthPromoType = z.infer<typeof AuthPromoTypeSchema>;

export const AuthValidatePromoRequestSchema = z.object({
  code: z.string().trim().min(3).max(40),
  type: AuthPromoTypeSchema,
});
export type AuthValidatePromoRequest = z.infer<typeof AuthValidatePromoRequestSchema>;

export const AuthValidatePromoResponseSchema = z.discriminatedUnion('valid', [
  z.object({
    valid: z.literal(true),
    type: AuthPromoTypeSchema,
    /** Coupon: % descuento sobre primer periodo. License: ignorar. */
    discount_percent: z.number().int().min(0).max(100).optional(),
    /** Coupon: período aplicable (1 = primer mes/año). */
    cycles: z.number().int().positive().optional(),
    /** License: SKU desbloqueado (e.g. `club_basic`, `free`). Coupon: ignorar. */
    plan_unlocked: z.string().optional(),
    /** ISO8601 — caducidad del código (no del descuento). */
    expires_at: z.string().datetime().optional(),
    /** Texto humano para confirmación: "20% de descuento durante 3 meses". */
    label: z.string(),
  }),
  z.object({
    valid: z.literal(false),
    reason: z.enum(['not_found', 'expired', 'used', 'wrong_type']),
  }),
]);
export type AuthValidatePromoResponse = z.infer<typeof AuthValidatePromoResponseSchema>;

export async function validatePromoRequest(
  body: AuthValidatePromoRequest,
): Promise<AuthValidatePromoResponse> {
  const parsed = AuthValidatePromoRequestSchema.parse(body);
  const response = await apiClient.post('auth/validate-promo', { json: parsed }).json();
  return AuthValidatePromoResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-verify-email  (R01.C08)
// ═══════════════════════════════════════════════════════════════════════════

export const AuthVerifyEmailRequestSchema = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/),
});
export type AuthVerifyEmailRequest = z.infer<typeof AuthVerifyEmailRequestSchema>;

export const AuthVerifyEmailResponseSchema = z.object({
  verified: z.literal(true),
  user: AuthCurrentUserResponseSchema,
  token: AuthTokenSchema,
});
export type AuthVerifyEmailResponse = z.infer<typeof AuthVerifyEmailResponseSchema>;

export async function verifyEmailRequest(
  body: AuthVerifyEmailRequest,
): Promise<AuthVerifyEmailResponse> {
  const parsed = AuthVerifyEmailRequestSchema.parse(body);
  const response = await apiClient.post('auth/verify-email', { json: parsed }).json();
  return AuthVerifyEmailResponseSchema.parse(response);
}

export const AuthResendVerificationRequestSchema = z.object({
  email: z.string().email(),
});
export type AuthResendVerificationRequest = z.infer<typeof AuthResendVerificationRequestSchema>;

export const AuthResendVerificationResponseSchema = z.object({
  sent: z.literal(true),
  cooldown_seconds: z.number().int().positive(),
});
export type AuthResendVerificationResponse = z.infer<typeof AuthResendVerificationResponseSchema>;

export async function resendVerificationRequest(
  body: AuthResendVerificationRequest,
): Promise<AuthResendVerificationResponse> {
  const parsed = AuthResendVerificationRequestSchema.parse(body);
  const response = await apiClient.post('auth/resend-verification', { json: parsed }).json();
  return AuthResendVerificationResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-recovery-request  (R01.C16)
// ═══════════════════════════════════════════════════════════════════════════

export const AuthRecoveryRequestSchema = z.object({
  email: z.string().email(),
});
export type AuthRecoveryRequest = z.infer<typeof AuthRecoveryRequestSchema>;

export const AuthRecoveryRequestResponseSchema = z.object({
  sent: z.literal(true),
  // Same response whether email exists (anti-enum).
  cooldown_seconds: z.number().int().positive(),
});
export type AuthRecoveryRequestResponse = z.infer<typeof AuthRecoveryRequestResponseSchema>;

export async function recoveryRequestRequest(
  body: AuthRecoveryRequest,
): Promise<AuthRecoveryRequestResponse> {
  const parsed = AuthRecoveryRequestSchema.parse(body);
  const response = await apiClient.post('auth/recovery/request', { json: parsed }).json();
  return AuthRecoveryRequestResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-recovery-confirm  (R01.C17)
// ═══════════════════════════════════════════════════════════════════════════

export const AuthRecoveryConfirmRequestSchema = z
  .object({
    token: z.string().min(10),
    new_password: z.string().min(8).max(128),
    new_password_confirm: z.string().min(8).max(128),
  })
  .refine((data) => data.new_password === data.new_password_confirm, {
    message: 'passwords_do_not_match',
    path: ['new_password_confirm'],
  });
export type AuthRecoveryConfirmRequest = z.infer<typeof AuthRecoveryConfirmRequestSchema>;

export const AuthRecoveryConfirmResponseSchema = z.object({
  reset: z.literal(true),
  user: AuthCurrentUserResponseSchema,
  token: AuthTokenSchema,
});
export type AuthRecoveryConfirmResponse = z.infer<typeof AuthRecoveryConfirmResponseSchema>;

export async function recoveryConfirmRequest(
  body: AuthRecoveryConfirmRequest,
): Promise<AuthRecoveryConfirmResponse> {
  const parsed = AuthRecoveryConfirmRequestSchema.parse(body);
  const response = await apiClient.post('auth/recovery/confirm', { json: parsed }).json();
  return AuthRecoveryConfirmResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-2fa-verify  (R01.C04 — 2FA Input)
// Invoked after login when response.requires_2fa === true.
// ═══════════════════════════════════════════════════════════════════════════

export const Auth2faVerifyRequestSchema = z.object({
  challenge_token: z.string().min(10),
  code: z.string().regex(/^\d{6}$/),
});
export type Auth2faVerifyRequest = z.infer<typeof Auth2faVerifyRequestSchema>;

export const Auth2faVerifyResponseSchema = z.object({
  verified: z.literal(true),
  user: AuthCurrentUserResponseSchema,
  token: AuthTokenSchema,
});
export type Auth2faVerifyResponse = z.infer<typeof Auth2faVerifyResponseSchema>;

export async function twoFaVerifyRequest(
  body: Auth2faVerifyRequest,
): Promise<Auth2faVerifyResponse> {
  const parsed = Auth2faVerifyRequestSchema.parse(body);
  const response = await apiClient.post('auth/2fa/verify', { json: parsed }).json();
  return Auth2faVerifyResponseSchema.parse(response);
}

export const Auth2faRecoveryRequestSchema = z.object({
  challenge_token: z.string().min(10),
  recovery_code: z.string().min(8),
});
export type Auth2faRecoveryRequest = z.infer<typeof Auth2faRecoveryRequestSchema>;

export async function twoFaRecoveryRequest(
  body: Auth2faRecoveryRequest,
): Promise<Auth2faVerifyResponse> {
  const parsed = Auth2faRecoveryRequestSchema.parse(body);
  const response = await apiClient.post('auth/2fa/recovery', { json: parsed }).json();
  return Auth2faVerifyResponseSchema.parse(response);
}
