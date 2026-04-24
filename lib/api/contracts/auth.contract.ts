// API contract: Auth — Login / Logout / Current user.
// Doctrine (Audio 1): components DO NOT embed mocks. They call these functions,
// which talk to the network. MSW intercepts and serves JSON fixtures.
// When real backend lands, only MSW goes off — functions and DTOs stay untouched.
//
// Traceability:
//   API-POST-auth-login         → POST /auth/login
//   API-POST-auth-logout        → POST /auth/logout
//   API-GET-auth-current-user   → GET  /auth/me
//   DTO-AuthLoginRequest        → body schema
//   DTO-AuthLoginResponse       → response schema

import { z } from 'zod';
import { apiClient } from '../client';

// ─────────────────────────── DTOs ───────────────────────────

export const AuthLoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  remember: z.boolean().default(false),
});
export type AuthLoginRequest = z.infer<typeof AuthLoginRequestSchema>;

export const AuthLoginResponseSchema = z.object({
  user: z.object({
    id: z.string().uuid(),
    email: z.string().email(),
    display_name: z.string(),
    role: z.enum([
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
    ]),
    avatar_url: z.string().url().nullable(),
  }),
  token: z.object({
    access: z.string(),
    refresh: z.string(),
    expires_at: z.string().datetime(),
  }),
  requires_2fa: z.boolean(),
});
export type AuthLoginResponse = z.infer<typeof AuthLoginResponseSchema>;

export const AuthCurrentUserResponseSchema = AuthLoginResponseSchema.shape.user;
export type AuthCurrentUser = z.infer<typeof AuthCurrentUserResponseSchema>;

// ─────────────────────────── Calls ──────────────────────────

export async function loginRequest(body: AuthLoginRequest): Promise<AuthLoginResponse> {
  const parsed = AuthLoginRequestSchema.parse(body);
  const response = await apiClient.post('auth/login', { json: parsed }).json();
  return AuthLoginResponseSchema.parse(response);
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post('auth/logout');
}

export async function currentUserRequest(): Promise<AuthCurrentUser> {
  const response = await apiClient.get('auth/me').json();
  return AuthCurrentUserResponseSchema.parse(response);
}
