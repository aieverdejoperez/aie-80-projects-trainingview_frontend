// API contract — GET feed
//
// Stream social de TrainingView (R009 — pantalla /feed). Lista paginada por cursor
// de items del feed: actividades completadas, logros desbloqueados y posts de texto
// de los atletas que el usuario sigue.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent). Los campos reflejan la primera
// hipótesis de UI de la tarjeta de feed; pueden ajustarse cuando el frame R009 esté
// cerrado en Figma. Si cambia la shape, actualizar contrato + mock en el mismo cambio.
//
// FRONTEND-FIRST (gap backend): AppApi NO expone ningún endpoint de feed. Este
// contrato `.strict()` + su mock MSW SON la spec ejecutable que el backend (Pedro)
// debe cumplir cuando implemente `GET /api/v1/feed`. Hasta entonces lo sirve MSW.
// Para conectar al backend real basta flip de NEXT_PUBLIC_MOCK_API=false.
//
// Casing: camelCase. El host .NET serializa camelCase por defecto.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

// ─── Sub-esquemas ────────────────────────────────────────────────────────────

/** Autor de un item del feed (proyección mínima del perfil público). */
// EL BACKEND MANDA `null` Y `.optional()` LO RECHAZA.
//
// `Program.cs:72-75` configura camelCase pero no `DefaultIgnoreCondition = WhenWritingNull`,
// asi que System.Text.Json escribe los nulls en la respuesta. En Zod `.optional()` acepta
// que la clave FALTE, no que valga `null`: son cosas distintas y aqui se notaba.
//
// Por eso los campos que el backend puede dejar vacios van con `.nullish()`, que es
// `.nullable().optional()`. Cuando el backend deje de mandar nulls esto sigue valiendo; al
// reves no. La cura de verdad es esa linea del backend; esto es el cinturon.
export const FeedAuthorSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable().optional(),
  })
  .strict();
export type FeedAuthor = z.infer<typeof FeedAuthorSchema>;

/** Tipo de item del feed. */
export const FeedItemKindSchema = z.enum(['activity', 'achievement', 'post']);
export type FeedItemKind = z.infer<typeof FeedItemKindSchema>;

/** Resumen de actividad embebido en items `kind: 'activity'`. */
export const FeedActivitySummarySchema = z
  .object({
    sport: z.string().min(1),
    distanceM: z.number().min(0).nullish(),
    durationMin: z.number().min(0).nullish(),
    date: z.string().min(1).nullish(),
  })
  .strict();
export type FeedActivitySummary = z.infer<typeof FeedActivitySummarySchema>;

/** Item individual del stream social. */
export const FeedItemSchema = z
  .object({
    id: z.string().min(1),
    author: FeedAuthorSchema,
    kind: FeedItemKindSchema,
    text: z.string().nullish(),
    activitySummary: FeedActivitySummarySchema.nullish(),
    createdAtUtc: z.string().min(1),
    likeCount: z.number().int().min(0),
    commentCount: z.number().int().min(0),
    likedByMe: z.boolean(),
  })
  .strict();
export type FeedItem = z.infer<typeof FeedItemSchema>;

// ─── Respuesta ───────────────────────────────────────────────────────────────

/** Página del feed. `nextCursor` ausente ⇒ no hay más páginas. */
export const FeedResponseSchema = z
  .object({
    items: z.array(FeedItemSchema),
    nextCursor: z.string().nullish(),
  })
  .strict();
export type FeedResponse = z.infer<typeof FeedResponseSchema>;

export interface FeedRequest {
  /** Cursor de paginación opcional; ausente ⇒ primera página. */
  cursor?: string;
}

/**
 * GET feed — lista paginada por cursor del stream social.
 * Parsea la respuesta con el schema strict (un campo extra falla ruidoso).
 */
export async function getFeed(params?: FeedRequest): Promise<FeedResponse> {
  const searchParams: Record<string, string> = {};
  if (params?.cursor) searchParams.cursor = params.cursor;

  const response = await apiClient.get('feed', { searchParams }).json();
  return FeedResponseSchema.parse(response);
}
