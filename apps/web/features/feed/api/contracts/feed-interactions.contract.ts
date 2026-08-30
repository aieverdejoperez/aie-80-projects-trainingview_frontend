// API contract — interacciones del feed
//   POST feed/{itemId}/like     → toggle de like
//   POST feed/{itemId}/comment  → crea comentario
//   GET  feed/{itemId}/comments → lista comentarios del item
//
// Stream social de TrainingView (R009 — pantalla /feed). Acciones sobre un item.
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent). El comentario y el resultado
// del like reflejan la primera hipótesis de UI; pueden ajustarse al cerrar el frame
// R009 en Figma. Si cambia la shape, actualizar contrato + mock en el mismo cambio.
//
// FRONTEND-FIRST (gap backend): AppApi NO expone estas rutas. Estos contratos
// `.strict()` + sus mocks MSW SON la spec ejecutable que el backend (Pedro) debe
// cumplir. Para conectar al backend real basta flip de NEXT_PUBLIC_MOCK_API=false.
//
// Casing: camelCase. El host .NET serializa camelCase por defecto.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import { FeedAuthorSchema } from './feed.contract';

// ─── like ──────────────────────────────────────────────────────────────────

/** Resultado del toggle de like sobre un item. */
export const FeedLikeResponseSchema = z
  .object({
    liked: z.boolean(),
    likeCount: z.number().int().min(0),
  })
  .strict();
export type FeedLikeResponse = z.infer<typeof FeedLikeResponseSchema>;

/**
 * POST feed/{itemId}/like — alterna el like del usuario sobre el item.
 * Devuelve el estado resultante (`liked`) y el contador actualizado.
 */
export async function postFeedLike(itemId: string): Promise<FeedLikeResponse> {
  const id = z.string().min(1).parse(itemId);
  const response = await apiClient.post(`feed/${id}/like`).json();
  return FeedLikeResponseSchema.parse(response);
}

// ─── seguir a alguien (toggle) ───────────────────────────────────────────────

/** Resultado del toggle de seguimiento sobre una persona. */
export const FeedFollowResponseSchema = z.object({ following: z.boolean() }).strict();
export type FeedFollowResponse = z.infer<typeof FeedFollowResponseSchema>;

/**
 * POST feed/suggestions/{personId}/follow — alterna si sigo a esa persona.
 *
 * Se CREA con el bloque «Sugerencias para ti» (`19137:7531`): un botón «Seguir» que no
 * sigue a nadie no es una sugerencia, es un adorno. Como el resto del muro, este contrato y
 * su mock son la especificación que el backend debe implementar.
 */
export async function postFeedFollow(personId: string): Promise<FeedFollowResponse> {
  const id = z.string().min(1).parse(personId);
  const response = await apiClient.post(`feed/suggestions/${id}/follow`).json();
  return FeedFollowResponseSchema.parse(response);
}

// ─── save (toggle) ───────────────────────────────────────────────────────────

/** Resultado del toggle de guardado sobre un item. */
export const FeedSaveResponseSchema = z.object({ saved: z.boolean() }).strict();
export type FeedSaveResponse = z.infer<typeof FeedSaveResponseSchema>;

/**
 * POST feed/{itemId}/save — alterna si la publicación está guardada.
 *
 * Es la cuarta acción del nodo (`19136:7503`), y aquí se dejó fuera «porque no hay endpoint
 * para guardar una publicación». El muro es frontend-first —este contrato y su mock SON la
 * especificación que el backend debe implementar, y así lo dice `feed.contract.ts`—, así que
 * lo que faltaba no era el endpoint: era declararlo. Tiene exactamente la misma forma que el
 * `like` de aquí al lado.
 */
export async function postFeedSave(itemId: string): Promise<FeedSaveResponse> {
  const id = z.string().min(1).parse(itemId);
  const response = await apiClient.post(`feed/${id}/save`).json();
  return FeedSaveResponseSchema.parse(response);
}

// ─── comment (create) ────────────────────────────────────────────────────────

/** Comentario de un item del feed. */
export const FeedCommentSchema = z
  .object({
    id: z.string().min(1),
    itemId: z.string().min(1),
    author: FeedAuthorSchema,
    text: z.string().min(1),
    createdAtUtc: z.string().min(1),
  })
  .strict();
export type FeedComment = z.infer<typeof FeedCommentSchema>;

/** Body para crear un comentario. */
export const FeedCommentRequestSchema = z
  .object({
    text: z.string().min(1).max(2000),
  })
  .strict();
export type FeedCommentRequest = z.infer<typeof FeedCommentRequestSchema>;

/**
 * POST feed/{itemId}/comment — crea un comentario en el item.
 * Valida el body out-bound y parsea el comentario creado con el schema strict.
 */
export async function postFeedComment(
  itemId: string,
  body: FeedCommentRequest,
): Promise<FeedComment> {
  const id = z.string().min(1).parse(itemId);
  const parsed = FeedCommentRequestSchema.parse(body);
  const response = await apiClient.post(`feed/${id}/comment`, { json: parsed }).json();
  return FeedCommentSchema.parse(response);
}

// ─── comments (list) ─────────────────────────────────────────────────────────

/** Lista de comentarios de un item. */
export const FeedCommentsResponseSchema = z
  .object({
    comments: z.array(FeedCommentSchema),
  })
  .strict();
export type FeedCommentsResponse = z.infer<typeof FeedCommentsResponseSchema>;

/**
 * GET feed/{itemId}/comments — lista los comentarios del item.
 * Parsea la respuesta con el schema strict.
 */
export async function getFeedComments(itemId: string): Promise<FeedCommentsResponse> {
  const id = z.string().min(1).parse(itemId);
  const response = await apiClient.get(`feed/${id}/comments`).json();
  return FeedCommentsResponseSchema.parse(response);
}
