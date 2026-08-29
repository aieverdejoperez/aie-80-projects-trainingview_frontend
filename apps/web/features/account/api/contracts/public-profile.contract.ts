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

/**
 * Una publicación del perfil, tal y como la pinta la rejilla del S4 (`19146:7559`).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUÉ HACE FALTA UN ENDPOINT NUEVO
 *
 * El S4 dibuja seis baldosas con las últimas salidas de esa persona. Para llenarlas hay
 * que poder pedir LAS PUBLICACIONES DE UN PERFIL, y eso no existe en ningún sitio:
 * `GET /feed` (SocialEndpoints.cs:55) no acepta NINGÚN parámetro —ni autor, ni cursor— y
 * no hay ningún otro endpoint por usuario. Barrido hecho.
 *
 * Filtrar el muro global por nombre de autor en el cliente NO vale: el muro trae una
 * página de lo que sigues, así que un perfil con 200 salidas enseñaría las 2 que
 * casualmente estuvieran en tu página y el contador diría otra cosa. Mentira por omisión.
 *
 * Así que se declara el endpoint que hace falta y MSW lo sirve, igual que el resto del
 * módulo —el propio contrato dice arriba que `by-handle` tampoco existe en el backend y
 * que el mock ES la spec ejecutable—. La petición queda escrita en `PLAN-Y-ENCARGOS.md`.
 */
export const PublicProfilePostSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    /** `code` del catálogo deportivo: decide el color de la baldosa. */
    sport: z.string().min(1),
    distance_m: z.number().min(0).nullable(),
    duration_min: z.number().min(0).nullable(),
    elevation_m: z.number().min(0).nullable(),
    like_count: z.number().int().nonnegative(),
    /**
     * El distintivo lima de la esquina («1 PR», «Nuevo deporte», «Grupal»).
     *
     * Juego CERRADO, no texto libre: es una etiqueta que el servidor calcula, y con
     * texto libre acabaría escribiéndose distinto en cada sitio. `null` = sin
     * distintivo, que es el caso normal.
     */
    highlight: z.enum(['personal_record', 'new_sport', 'group']).nullable(),
    date: z.string().datetime({ offset: true }),
  })
  .strict();
export type PublicProfilePost = z.infer<typeof PublicProfilePostSchema>;

export const PublicProfilePostsResponseSchema = z
  .object({
    posts: z.array(PublicProfilePostSchema),
    /** Cuántas tiene en total: la rejilla enseña las primeras, no todas. */
    total: z.number().int().nonnegative(),
  })
  .strict();
export type PublicProfilePostsResponse = z.infer<typeof PublicProfilePostsResponseSchema>;

/** GET users/by-handle/{handle}/posts → las últimas publicaciones de ese perfil. */
export async function getPublicProfilePosts(handle: string): Promise<PublicProfilePostsResponse> {
  const response = await apiClient.get(`users/by-handle/${handle}/posts`).json();
  return PublicProfilePostsResponseSchema.parse(response);
}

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
