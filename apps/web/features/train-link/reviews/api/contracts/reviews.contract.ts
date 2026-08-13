// API contract — train-link/reviews (GET listado · POST crear)
// Marketplace de coaching: reseñas que los atletas dejan a un coach.
//
// FRONTEND-FIRST: el backend (AppApi) NO expone estas rutas. El contrato Zod
// (.strict()) + el mock MSW SON la spec ejecutable (doctrina API-ready §6).
//
// ⚠️ SHAPE PRELIMINAR — validar con diseño (Laurent) antes de wirear UI real.
// Campos derivados de la pantalla R040 (reseñas). Fechas en ISO-8601 UTC
// (offset Z); rating entero 1–5.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const ReviewSchema = z
  .object({
    id: z.string().min(1),
    coachId: z.string().min(1),
    athleteName: z.string().min(1),
    /** Puntuación entera 1–5 estrellas. */
    rating: z.number().int().min(1).max(5),
    comment: z.string().optional(),
    createdAtUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type Review = z.infer<typeof ReviewSchema>;

export const ReviewsResponseSchema = z
  .object({
    reviews: z.array(ReviewSchema),
  })
  .strict();
export type ReviewsResponse = z.infer<typeof ReviewsResponseSchema>;

/** GET train-link/reviews — reseñas (filtrables por coach vía query opcional). */
export async function getReviews(): Promise<ReviewsResponse> {
  const response = await apiClient.get('train-link/reviews').json();
  return ReviewsResponseSchema.parse(response);
}

// ── POST train-link/reviews — crear reseña ───────────────────────────────────
export const CreateReviewRequestSchema = z
  .object({
    coachId: z.string().min(1),
    rating: z.number().int().min(1).max(5),
    comment: z.string().optional(),
  })
  .strict();
export type CreateReviewRequest = z.infer<typeof CreateReviewRequestSchema>;

export const CreateReviewResponseSchema = ReviewSchema;
export type CreateReviewResponse = z.infer<typeof CreateReviewResponseSchema>;

/**
 * POST train-link/reviews — crea una reseña para un coach.
 * Valida el body out-bound y parsea la reseña creada strict.
 */
export async function postReview(body: CreateReviewRequest): Promise<CreateReviewResponse> {
  const parsed = CreateReviewRequestSchema.parse(body);
  const response = await apiClient.post('train-link/reviews', { json: parsed }).json();
  return CreateReviewResponseSchema.parse(response);
}
