import { apiClient } from "@/lib/api/client";
import { z } from "zod";

export const ActivityVisibilityValueSchema = z.boolean().nullable();
export const ActivityVisibilityOriginSchema = z.enum([
	"activity",
	"planification",
	"season",
	"safe_default",
]);
export const SetActivityVisibilityRequestSchema = z
	.object({ is_public: ActivityVisibilityValueSchema })
	.strict();
export const ActivityVisibilityResponseSchema = z
	.object({
		activity_id: z.string().min(1),
		configured_is_public: ActivityVisibilityValueSchema,
		effective_is_public: z.boolean(),
		resolved_from: ActivityVisibilityOriginSchema,
	})
	.strict()
	.transform(
		({
			activity_id,
			configured_is_public,
			effective_is_public,
			resolved_from,
		}) => ({
			activityId: activity_id,
			configuredIsPublic: configured_is_public,
			effectiveIsPublic: effective_is_public,
			resolvedFrom: resolved_from,
		}),
	);
export type ActivityVisibilityResponse = z.infer<
	typeof ActivityVisibilityResponseSchema
>;
export type SetActivityVisibilityRequest = z.infer<
	typeof SetActivityVisibilityRequestSchema
>;

export async function getActivityVisibility(
	activityId: string,
): Promise<ActivityVisibilityResponse> {
	const response = await apiClient
		.get(`activity/${activityId}/visibility`)
		.json();
	return ActivityVisibilityResponseSchema.parse(response);
}

export async function setActivityVisibility(
	activityId: string,
	isPublic: boolean | null,
) {
	const body = SetActivityVisibilityRequestSchema.parse({
		is_public: isPublic,
	});
	const response = await apiClient
		.put(`activity/${activityId}/visibility`, { json: body })
		.json();
	return ActivityVisibilityResponseSchema.parse(response);
}
