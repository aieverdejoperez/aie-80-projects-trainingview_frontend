// API contract — POST /auth/register (R01.C07).
//
// RN-A-000 (CLAUDE.md §6): TODOS los usuarios nacen athlete; `initial_intent`
// guía onboarding pero NO cambia rol. `role` legacy se acepta para retrocompat
// pero el servidor lo ignora — siempre crea user_role_assignments(role='athlete').
// Upgrades a coach/health_pro/org_owner/business_owner = post-registro vía Settings.
//
// Migrado de `lib/api/contracts/auth.contract.ts` en TV-527.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import { AuthInitialIntentSchema, UserRoleSchema } from './_shared';

export const AuthRegisterRequestSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8).max(128),
    password_confirm: z.string().min(8).max(128),
    username: z.string().trim().min(3).max(40).optional(),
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
    birth_date: z.string(),
    guardian_email: z.string().email().optional(),
  })
  .refine((data) => data.password === data.password_confirm, {
    message: 'passwords_do_not_match',
    path: ['password_confirm'],
  })
  .refine((data) => Boolean(data.username || data.full_name), {
    message: 'username_required',
    path: ['username'],
  });
export type AuthRegisterRequest = z.infer<typeof AuthRegisterRequestSchema>;

const AuthRegisterResponseRawSchema = z
  .object({
    email: z.string().email(),
    user_id: z.string().uuid().optional(),
    userId: z.string().uuid().optional(),
    verification_required: z.literal(true).optional(),
    verificationRequired: z.literal(true).optional(),
    verification_expires_at: z.string().datetime().optional(),
    accessTokenExpiresAt: z.string().datetime().optional(),
    verification_code: z.string().min(6).max(6).optional().nullable(),
    verificationCode: z.string().min(6).max(6).optional().nullable(),
  })
  .passthrough();

export const AuthRegisterResponseSchema = AuthRegisterResponseRawSchema.transform((response) => {
  const user_id = response.user_id ?? response.userId;
  if (!user_id) {
    throw new Error('Invalid register response');
  }

  return {
    user_id,
    email: response.email,
    verification_required: true as const,
    verification_code: response.verification_code ?? response.verificationCode ?? null,
  };
});
export type AuthRegisterResponse = z.infer<typeof AuthRegisterResponseSchema>;

export async function registerRequest(body: AuthRegisterRequest): Promise<AuthRegisterResponse> {
  const parsed = AuthRegisterRequestSchema.parse(body);
  const username = (
    parsed.username?.trim() ||
    parsed.full_name?.trim() ||
    parsed.email.split('@')[0] ||
    'usuario'
  ).trim();

  const backendBody = {
    username,
    email: parsed.email,
    password: parsed.password,
    initialIntent: parsed.initial_intent ?? 'athlete',
    birthDate: parsed.birth_date,
    guardianEmail: parsed.guardian_email,
    acceptedTerms: true,
    acceptedCommercialCommunications: parsed.marketing_opt_in,
  };

  let response: Record<string, unknown> | undefined;
  try {
    response = (await apiClient.post('auth/register', { json: backendBody }).json()) as
      | Record<string, unknown>
      | undefined;
  } catch (error) {
    throw await normalizeApiError(error);
  }

  return AuthRegisterResponseSchema.parse(response);
}
