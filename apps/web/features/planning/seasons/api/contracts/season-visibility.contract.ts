import { apiClient } from "@/lib/api/client";
import { z } from "zod";

export const SeasonVisibilityResponseSchema = z
	.object({
		season_id: z.string().min(1),
		is_public: z.boolean(),
	})
	.strict()
	.transform(({ season_id, is_public }) => ({
		seasonId: season_id,
		isPublic: is_public,
	}));
export type SeasonVisibilityResponse = z.infer<
	typeof SeasonVisibilityResponseSchema
>;

export const SetSeasonVisibilityRequestSchema = z
	.object({ is_public: z.boolean() })
	.strict();
export type SetSeasonVisibilityRequest = z.infer<
	typeof SetSeasonVisibilityRequestSchema
>;

export async function getSeasonVisibility(
	seasonId: string,
): Promise<SeasonVisibilityResponse> {
	const response = await apiClient.get(`season/${seasonId}/visibility`).json();
	return SeasonVisibilityResponseSchema.parse(response);
}

export async function setSeasonVisibility(seasonId: string, isPublic: boolean) {
	const body = SetSeasonVisibilityRequestSchema.parse({ is_public: isPublic });
	const response = await apiClient
		.put(`season/${seasonId}/visibility`, { json: body })
		.json();
	return SeasonVisibilityResponseSchema.parse(response);
}
