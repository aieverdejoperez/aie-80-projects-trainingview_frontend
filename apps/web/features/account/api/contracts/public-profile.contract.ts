// API contract — Perfil público social (R17 — /perfil/[handle]).
// Follow / unfollow incluidos.
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Patrón de referencia: profile.contract.ts. `.strict()`, casing único, mock alineado.
//
// FE-first, transport-mock: GET users/by-handle/:handle + follow/unfollow NO existen en
// el backend (verificado read-only). El mock MSW + fixture SON la spec ejecutable.
// Casing snake_case.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

export const PublicProfileBadgeSchema = z
  .object({
    code: z.string().min(1),
    label: z.string().min(1),
    icon: z.string().min(1),
  })
  .strict();
export type PublicProfileBadge = z.infer<typeof PublicProfileBadgeSchema>;

export const PublicProfileSchema = z
  .object({
    handle: z.string().min(1),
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
    badges: z.array(PublicProfileBadgeSchema),
    primary_sports: z.array(z.string()),
    joined_at: z.string().datetime(),
    visibility: z.enum(['public', 'followers', 'private']),
  })
  .strict();
export type PublicProfile = z.infer<typeof PublicProfileSchema>;

const FollowResponseSchema = z.object({ ok: z.literal(true), following: z.boolean() }).strict();
export type FollowResponse = z.infer<typeof FollowResponseSchema>;

export async function getPublicProfile(handle: string): Promise<PublicProfile> {
  const response = await apiClient.get(`users/by-handle/${handle}`).json();
  return PublicProfileSchema.parse(response);
}

export async function followUser(handle: string): Promise<FollowResponse> {
  const response = await apiClient.post(`users/by-handle/${handle}/follow`).json();
  return FollowResponseSchema.parse(response);
}

export async function unfollowUser(handle: string): Promise<FollowResponse> {
  const response = await apiClient.post(`users/by-handle/${handle}/unfollow`).json();
  return FollowResponseSchema.parse(response);
}
