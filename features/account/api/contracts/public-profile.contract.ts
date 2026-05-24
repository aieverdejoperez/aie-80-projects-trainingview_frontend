// API contract — Perfil público social (R17 — /perfil/[handle]).
// Follow / unfollow incluidos.
//
// Migrado de `lib/api/contracts/account.contract.ts` en TV-527.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

export const PublicProfileSchema = z.object({
  handle: z.string(),
  display_name: z.string(),
  avatar_url: z.string().url().nullable(),
  bio: z.string(),
  city: z.string().nullable(),
  country: z.string().length(2).nullable(),
  followers_count: z.number().int().nonnegative(),
  following_count: z.number().int().nonnegative(),
  workouts_count: z.number().int().nonnegative(),
  is_following: z.boolean(),
  is_self: z.boolean(),
  badges: z.array(z.object({ code: z.string(), label: z.string(), icon: z.string() })),
  primary_sports: z.array(z.string()),
  joined_at: z.string().datetime(),
  visibility: z.enum(['public', 'followers', 'private']),
});
export type PublicProfile = z.infer<typeof PublicProfileSchema>;

export async function getPublicProfile(handle: string): Promise<PublicProfile> {
  const response = await apiClient.get(`users/by-handle/${handle}`).json();
  return PublicProfileSchema.parse(response);
}

export async function followUser(handle: string): Promise<{ ok: true; following: boolean }> {
  return (await apiClient.post(`users/by-handle/${handle}/follow`).json()) as {
    ok: true;
    following: boolean;
  };
}

export async function unfollowUser(handle: string): Promise<{ ok: true; following: boolean }> {
  return (await apiClient.post(`users/by-handle/${handle}/unfollow`).json()) as {
    ok: true;
    following: boolean;
  };
}
