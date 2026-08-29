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

/**
 * Resumen de actividad embebido en items `kind: 'activity'`.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ESTE CONTRATO ES LA ESPECIFICACIÓN, PORQUE NO HAY BACKEND DETRÁS
 *
 * Medido el 29-08-2026 sobre `api-spec/app-api.json`, que tiene 128 rutas: **ni una sola**
 * de `feed`, `social`, `posts` o `reactions`. El muro entero es frontend-first sobre MSW,
 * igual que `performance.contract.ts`, que lo dice con estas palabras: «este contrato + su
 * mock MSW son la SPEC EJECUTABLE que el backend debe implementar».
 *
 * Eso cambia el criterio de qué se puede declarar. La regla sigue siendo no inventar
 * MECÁNICAS —«guardar una publicación» o las fotos no entran, porque son funcionalidades
 * enteras sin sitio en el producto—, pero los CAMPOS de una actividad que cualquier reloj
 * registra sí: el nodo S1 (`19136:7434`) pide tres cifras y un reparto de zonas, y no
 * declararlos sólo conseguía que la tarjeta enseñara dos.
 */
export const FeedActivitySummarySchema = z
  .object({
    sport: z.string().min(1),
    distanceM: z.number().min(0).nullish(),
    durationMin: z.number().min(0).nullish(),
    /** Desnivel positivo en metros — la tercera cifra del nodo («486 m+»). */
    elevationGainM: z.number().min(0).nullish(),
    /** Dónde se hizo («Palma de Mallorca»), junto al deporte y la hora en la cabecera. */
    location: z.string().min(1).nullish(),
    /**
     * Reparto del tiempo por zona, 1–5, en tanto por ciento.
     *
     * Es la barra de colores del nodo con su rótulo («34 % en Z3 · 8 % en Z5»). Se manda el
     * PORCENTAJE y no los minutos: la barra sólo necesita la proporción, y así no hay dos
     * sitios donde una misma actividad pueda contradecirse sobre cuánto duró.
     */
    zones: z
      .array(
        z
          .object({
            zone: z.number().int().min(1).max(5),
            pct: z.number().min(0).max(100),
          })
          .strict(),
      )
      .nullish(),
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
