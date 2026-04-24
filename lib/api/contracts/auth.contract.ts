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
// API-POST-auth-login  (R01.C01, R01.C02)
// ═══════════════════════════════════════════════════════════════════════════

export const AuthLoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  remember: z.boolean().default(false),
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

export const AuthSsoProviderSchema = z.enum(['google', 'apple']);
export type AuthSsoProvider = z.infer<typeof AuthSsoProviderSchema>;

export const AuthSsoStartRequestSchema = z.object({
  provider: AuthSsoProviderSchema,
  intent: z.enum(['login', 'register']),
  return_to: z.string().optional(),
});
export type AuthSsoStartRequest = z.infer<typeof AuthSsoStartRequestSchema>;

export const AuthSsoStartResponseSchema = z.object({
  redirect_url: z.string().url(),
  state: z.string(),
});
export type AuthSsoStartResponse = z.infer<typeof AuthSsoStartResponseSchema>;

export async function ssoStartRequest(body: AuthSsoStartRequest): Promise<AuthSsoStartResponse> {
  const parsed = AuthSsoStartRequestSchema.parse(body);
  const response = await apiClient.post('auth/sso/start', { json: parsed }).json();
  return AuthSsoStartResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-auth-register  (R01.C07)
// ═══════════════════════════════════════════════════════════════════════════

export const AuthRegisterRequestSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8).max(128),
    password_confirm: z.string().min(8).max(128),
    role: UserRoleSchema,
    accepted_terms: z.literal(true),
    accepted_privacy: z.literal(true),
    marketing_opt_in: z.boolean().default(false),
    coupon_code: z.string().trim().max(40).optional(),
    license_code: z.string().trim().max(40).optional(),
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
