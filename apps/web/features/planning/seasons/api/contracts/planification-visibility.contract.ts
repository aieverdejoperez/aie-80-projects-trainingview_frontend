import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const PlanificationVisibilityResponseSchema = z
  .object({
    planification_id: z.string().min(1),
    configured_is_public: z.boolean().nullable(),
    effective_is_public: z.boolean(),
  })
  .strict()
  .transform(({ planification_id, configured_is_public, effective_is_public }) => ({
    planificationId: planification_id,
    configuredIsPublic: configured_is_public,
    effectiveIsPublic: effective_is_public,
  }));
export type PlanificationVisibilityResponse = z.infer<typeof PlanificationVisibilityResponseSchema>;

export const SetPlanificationVisibilityRequestSchema = z
  .object({ is_public: z.boolean().nullable() })
  .strict();
export type SetPlanificationVisibilityRequest = z.infer<
  typeof SetPlanificationVisibilityRequestSchema
>;

export async function getPlanificationVisibility(
  planificationId: string,
): Promise<PlanificationVisibilityResponse> {
  const response = await apiClient.get(`planification/${planificationId}/visibility`).json();
  return PlanificationVisibilityResponseSchema.parse(response);
}

export async function setPlanificationVisibility(
  planificationId: string,
  isPublic: boolean | null,
): Promise<PlanificationVisibilityResponse> {
  const body = SetPlanificationVisibilityRequestSchema.parse({
    is_public: isPublic,
  });
  const response = await apiClient
    .put(`planification/${planificationId}/visibility`, { json: body })
    .json();
  return PlanificationVisibilityResponseSchema.parse(response);
}
