import { z } from 'zod';
import { UserSchema } from '../user';

// ── Requests ────────────────────────────────────────────────────────────────

export const AuthLoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type AuthLoginRequest = z.infer<typeof AuthLoginRequestSchema>;

export const AuthRegisterRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  username: z.string().min(1).optional(),
});
export type AuthRegisterRequest = z.infer<typeof AuthRegisterRequestSchema>;

export const AuthMagicLinkRequestSchema = z.object({
  email: z.string().email(),
});
export type AuthMagicLinkRequest = z.infer<typeof AuthMagicLinkRequestSchema>;

export const AuthRecoveryRequestSchema = z.object({
  email: z.string().email(),
});
export type AuthRecoveryRequest = z.infer<typeof AuthRecoveryRequestSchema>;

// ── Session / tokens ─────────────────────────────────────────────────────────

export const AuthSessionSchema = z.object({
  userId: z.string().uuid(),
  sessionId: z.string().uuid(),
  accessToken: z.string().min(1),
  accessTokenExpiresAt: z.string().datetime({ offset: true }),
  refreshTokenExpiresAt: z.string().datetime({ offset: true }),
});
export type AuthSession = z.infer<typeof AuthSessionSchema>;

export const AuthTwoFaChallengeSchema = z.object({
  requires2fa: z.literal(true),
  challengeToken: z.string().min(1),
});
export type AuthTwoFaChallenge = z.infer<typeof AuthTwoFaChallengeSchema>;

// ── Responses (normalized — same shape for web + desktop) ────────────────────

export type AuthLoginResponse = {
  userId: string;
  sessionId: string | null;
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
  requires2fa: boolean;
  challengeToken: string | null;
  user: z.infer<typeof UserSchema> | null;
};

export type AuthCurrentUser = z.infer<typeof UserSchema>;

// ── Error codes ──────────────────────────────────────────────────────────────

export const AuthErrorCodeSchema = z.enum([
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
]);
export type AuthErrorCode = z.infer<typeof AuthErrorCodeSchema>;

export const AuthInitialIntentSchema = z.enum(['athlete', 'pro', 'business']);
export type AuthInitialIntent = z.infer<typeof AuthInitialIntentSchema>;
