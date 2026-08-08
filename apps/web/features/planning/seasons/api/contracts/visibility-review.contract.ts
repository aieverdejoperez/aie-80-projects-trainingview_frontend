import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const VisibilityExceptionCountsSchema = z
  .object({
    public_count: z.number().int().nonnegative(),
    private_count: z.number().int().nonnegative(),
    unresolved_count: z.number().int().nonnegative(),
  })
  .strict();

export const VisibilityExceptionActivitySchema = z
  .object({
    activity_id: z.string().min(1),
    name: z.string().min(1),
    state: z.enum(['public', 'private', 'unresolved']),
  })
  .strict();

export const VisibilityReviewPlanificationSchema = z
  .object({
    planification_id: z.string().min(1),
    name: z.string().min(1),
    counts: VisibilityExceptionCountsSchema,
    activities: z.array(VisibilityExceptionActivitySchema).default([]),
  })
  .strict();

export const VisibilityReviewSchema = z
  .object({
    review_token: z.string().min(1),
    target_is_public: z.boolean(),
    counts: VisibilityExceptionCountsSchema,
    planifications: z.array(VisibilityReviewPlanificationSchema).default([]),
  })
  .strict();
export type VisibilityReview = z.infer<typeof VisibilityReviewSchema>;

export const VisibilityResetRequestSchema = z
  .object({
    is_public: z.boolean(),
    review_token: z.string().min(1),
    reset_descendants: z.boolean(),
  })
  .strict();
export type VisibilityResetRequest = z.infer<typeof VisibilityResetRequestSchema>;

export async function reviewSeasonVisibility(seasonId: string, isPublic: boolean) {
  const response = await apiClient
    .get(`season/${seasonId}/visibility/review`, {
      searchParams: { is_public: String(isPublic) },
    })
    .json();
  return VisibilityReviewSchema.parse(response);
}

export async function resetSeasonVisibility(seasonId: string, request: VisibilityResetRequest) {
  const response = await apiClient
    .post(`season/${seasonId}/visibility/reset`, {
      json: VisibilityResetRequestSchema.parse(request),
    })
    .json();
  return VisibilityReviewSchema.parse(response);
}

export async function reviewPlanificationVisibility(planificationId: string, isPublic: boolean) {
  const response = await apiClient
    .get(`planification/${planificationId}/visibility/review`, {
      searchParams: { is_public: String(isPublic) },
    })
    .json();
  return VisibilityReviewSchema.parse(response);
}

export async function resetPlanificationVisibility(
  planificationId: string,
  request: VisibilityResetRequest,
) {
  const response = await apiClient
    .post(`planification/${planificationId}/visibility/reset`, {
      json: VisibilityResetRequestSchema.parse(request),
    })
    .json();
  return VisibilityReviewSchema.parse(response);
}
