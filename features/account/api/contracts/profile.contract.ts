// API contract — Perfil del usuario logueado (R047 / R24.C01).
// GET + PATCH /users/me/profile + email-status + handle-availability.
//
// Migrado de `lib/api/contracts/account.contract.ts` en TV-527.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

// ═══════════════════════════════════════════════════════════════════════════
// API-GET-users-me  · API-PATCH-users-me
// ═══════════════════════════════════════════════════════════════════════════

const UserProfileRawSchema = z
  .object({
    id: z.string().uuid().optional(),
    userId: z.string().uuid().optional(),
    email: z.string().email().optional(),
    emailVerified: z.boolean().optional(),
    email_verified: z.boolean().optional(),
    firstName: z.string().min(0).max(40).optional(),
    first_name: z.string().min(0).max(40).optional(),
    lastName: z.string().min(0).max(40).optional(),
    last_name: z.string().min(0).max(40).optional(),
    displayName: z.string().optional(),
    display_name: z.string().optional(),
    handle: z.string().optional(),
    avatarUrl: z.string().url().nullable().optional(),
    avatar_url: z.string().url().nullable().optional(),
    bio: z.string().max(500).optional(),
    phone: z.string().max(24).nullable().optional(),
    birthDate: z.string().nullable().optional(),
    birth_date: z.string().nullable().optional(),
    dateOfBirth: z.string().nullable().optional(),
    date_of_birth: z.string().nullable().optional(),
    city: z.string().max(80).optional(),
    country: z.string().length(2).nullable().optional(),
    timeZone: z.string().optional(),
    timezone: z.string().optional(),
    locale: z.string().min(2).max(8).optional(),
    oauthProvider: z.enum(['google', 'apple', 'microsoft']).nullable().optional(),
    oauth_provider: z.enum(['google', 'apple', 'microsoft']).nullable().optional(),
    isMinor: z.boolean().optional(),
    is_minor: z.boolean().optional(),
    twoFactorEnabled: z.boolean().optional(),
    two_factor_enabled: z.boolean().optional(),
    createdAt: z.string().datetime().optional(),
    created_at: z.string().datetime().optional(),
    sports: z.array(z.unknown()).optional(),
  })
  .passthrough();

export const UserProfileSchema = UserProfileRawSchema.transform((response) => {
  const id = response.id ?? response.userId;
  if (!id) {
    throw new Error('Invalid profile response');
  }

  const firstName = response.firstName ?? response.first_name ?? '';
  const lastName = response.lastName ?? response.last_name ?? '';
  const displayName =
    response.displayName ?? response.display_name ?? `${firstName} ${lastName}`.trim();
  const email = response.email ?? '';
  const timeZone = response.timeZone ?? response.timezone ?? 'Europe/Madrid';

  return {
    id,
    email,
    email_verified: response.emailVerified ?? response.email_verified ?? false,
    first_name: firstName,
    last_name: lastName,
    display_name: displayName || email,
    handle: response.handle ?? '',
    avatar_url: response.avatarUrl ?? response.avatar_url ?? null,
    bio: response.bio ?? '',
    phone: response.phone ?? null,
    date_of_birth:
      response.birthDate ??
      response.birth_date ??
      response.dateOfBirth ??
      response.date_of_birth ??
      null,
    city: response.city ?? '',
    country: response.country ?? null,
    timezone: timeZone,
    locale: response.locale ?? 'es-ES',
    oauth_provider: response.oauthProvider ?? response.oauth_provider ?? null,
    is_minor: response.isMinor ?? response.is_minor ?? false,
    two_factor_enabled: response.twoFactorEnabled ?? response.two_factor_enabled ?? false,
    created_at: response.createdAt ?? response.created_at ?? new Date(0).toISOString(),
    sports: response.sports ?? [],
  };
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export async function getUserProfile(): Promise<UserProfile> {
  const response = await apiClient.get('users/me/profile').json();
  return UserProfileSchema.parse(response);
}

export const UserProfileUpdateSchema = z.object({
  first_name: z.string().trim().min(0).max(40).optional(),
  last_name: z.string().trim().min(0).max(40).optional(),
  handle: z
    .string()
    .regex(/^[a-z0-9_-]{3,30}$/)
    .optional(),
  bio: z.string().max(500).optional(),
  city: z.string().max(80).optional(),
  country: z.string().length(2).nullable().optional(),
  timezone: z.string().optional(),
  locale: z.string().min(2).max(8).optional(),
  avatar_url: z.string().url().nullable().optional(),
});
export type UserProfileUpdate = z.infer<typeof UserProfileUpdateSchema>;

export async function updateUserProfile(body: UserProfileUpdate): Promise<UserProfile> {
  const parsed = UserProfileUpdateSchema.parse(body);
  const response = await apiClient.patch('users/me/profile', { json: parsed }).json();
  return UserProfileSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-GET-auth-email-status  (R002.C006 register onBlur 3 estados)
// Verde libre · Amarillo existe-no-validado · Rojo existe-validado.
// ═══════════════════════════════════════════════════════════════════════════

export const EmailStatusSchema = z.object({
  email: z.string().email(),
  status: z.enum(['available', 'pending_verification', 'registered']),
});
export type EmailStatus = z.infer<typeof EmailStatusSchema>;

export async function checkEmailStatus(email: string): Promise<EmailStatus> {
  const response = await apiClient
    .get(`auth/email-status?email=${encodeURIComponent(email)}`)
    .json();
  return EmailStatusSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-GET-users-handle-availability  (R047 + R002.C051 SSO convergence)
// ═══════════════════════════════════════════════════════════════════════════

export const HandleAvailabilitySchema = z.object({
  handle: z.string(),
  available: z.boolean(),
  suggestions: z.array(z.string()).max(3),
});
export type HandleAvailability = z.infer<typeof HandleAvailabilitySchema>;

export async function checkHandleAvailability(handle: string): Promise<HandleAvailability> {
  const response = await apiClient
    .get(`users/handle-availability?handle=${encodeURIComponent(handle)}`)
    .json();
  return HandleAvailabilitySchema.parse(response);
}
