// API contract - SSO completo (start + callback + complete).
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import { AuthCurrentUserResponseSchema, AuthTokenSchema } from './_shared';

export const AuthSsoProviderSchema = z.enum(['google', 'apple', 'microsoft', 'facebook']);
export type AuthSsoProvider = z.infer<typeof AuthSsoProviderSchema>;

export const AuthSsoProviderProfileSchema = z
  .object({
    provider: AuthSsoProviderSchema,
    email: z.string().email(),
    email_verified: z.boolean().optional(),
    emailVerified: z.boolean().optional(),
    full_name: z.string().nullable().optional(),
    fullName: z.string().nullable().optional(),
    avatar_url: z.string().url().nullable().optional(),
    avatarUrl: z.string().url().nullable().optional(),
  })
  .transform((profile) => ({
    provider: profile.provider,
    email: profile.email,
    email_verified: profile.email_verified ?? profile.emailVerified ?? true,
    full_name: profile.full_name ?? profile.fullName ?? null,
    avatar_url: profile.avatar_url ?? profile.avatarUrl ?? null,
  }));
export type AuthSsoProviderProfile = z.infer<typeof AuthSsoProviderProfileSchema>;

// POST /auth/sso/start
// El backend devuelve redirectUrl + state.
export const AuthSsoStartRequestSchema = z.object({
  provider: AuthSsoProviderSchema,
  intent: z.enum(['login', 'register']),
  returnTo: z.string().optional(),
});
export type AuthSsoStartRequest = z.infer<typeof AuthSsoStartRequestSchema>;

export const AuthSsoStartResponseSchema = z
  .object({
    redirectUrl: z.string().min(1).optional(),
    redirect_url: z.string().min(1).optional(),
    state: z.string(),
  })
  .transform((response) => ({
    redirectUrl: response.redirectUrl ?? response.redirect_url ?? '',
    state: response.state,
  }));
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

// POST /auth/sso/callback
// Backend exchanges code + state and returns one of:
// logged_in, needs_completion, no_account, error.
export const AuthSsoCallbackRequestSchema = z.object({
  provider: AuthSsoProviderSchema,
  code: z.string().min(4),
  state: z.string().min(4),
  intent: z.enum(['login', 'register']).default('register'),
});
export type AuthSsoCallbackRequest = z.infer<typeof AuthSsoCallbackRequestSchema>;

export const AuthSsoCallbackResponseSchema = z.discriminatedUnion('status', [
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
    challenge_token: z.string().min(1).optional(),
  }),
  z.object({
    status: z.literal('needs_completion'),
    signup_token: z.string().min(10),
    provider_profile: AuthSsoProviderProfileSchema,
  }),
  z.object({
    status: z.literal('no_account'),
    signup_token: z.string().min(10),
    provider_profile: AuthSsoProviderProfileSchema,
  }),
  z.object({
    status: z.literal('error'),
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

// POST /auth/sso/complete
export const AuthSsoCompleteRequestSchema = z.object({
  signupToken: z.string().min(10),
  username: z.string().trim().min(3).max(40),
  fullName: z.string().trim().min(2).max(80).optional(),
  acceptedTerms: z.literal(true),
  acceptedPrivacy: z.literal(true),
  marketingOptIn: z.boolean().default(false),
  couponCode: z.string().trim().max(40).optional(),
  licenseCode: z.string().trim().max(40).optional(),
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
