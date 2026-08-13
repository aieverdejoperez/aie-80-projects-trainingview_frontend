import { apiClient } from "@/lib/api/client";
import { z } from "zod";

export const USER_RELATIONS_KEY = ["user-relations"] as const;
export const UserRelationStatusSchema = z.enum([
	"pending",
	"active",
	"rejected",
]);
export type UserRelationStatus = z.infer<typeof UserRelationStatusSchema>;
export const UserRelationSchema = z
	.object({
		id: z.string().uuid(),
		requesterUserId: z.string().uuid(),
		recipientUserId: z.string().uuid(),
		status: UserRelationStatusSchema,
		createdAt: z.string().datetime({ offset: true }),
		respondedAt: z.string().datetime({ offset: true }).nullable(),
		terminalReason: z.string().nullable(),
		version: z.number().int().nonnegative(),
	})
	.strict();
export type UserRelation = z.infer<typeof UserRelationSchema>;
export const UserRelationListSchema = z.array(UserRelationSchema);
export const UserRelationDetailSchema = UserRelationSchema;
export const RequestUserRelationSchema = z
	.object({ recipientUserId: z.string().uuid() })
	.strict();
export const AcceptUserRelationResponseSchema = UserRelationSchema;
export const RejectUserRelationResponseSchema = UserRelationSchema;

export async function listUserRelations(): Promise<UserRelation[]> {
	return UserRelationListSchema.parse(
		await apiClient.get("user-relations").json(),
	);
}
export async function getUserRelation(
	relationId: string,
): Promise<UserRelation> {
	return UserRelationDetailSchema.parse(
		await apiClient.get(`user-relations/${relationId}`).json(),
	);
}
export async function requestUserRelation(
	recipientUserId: string,
): Promise<UserRelation> {
	const body = RequestUserRelationSchema.parse({ recipientUserId });
	return UserRelationSchema.parse(
		await apiClient.post("user-relations", { json: body }).json(),
	);
}
export async function acceptUserRelation(
	relationId: string,
): Promise<UserRelation> {
	return AcceptUserRelationResponseSchema.parse(
		await apiClient.post(`user-relations/${relationId}/accept`).json(),
	);
}
export async function rejectUserRelation(
	relationId: string,
): Promise<UserRelation> {
	return RejectUserRelationResponseSchema.parse(
		await apiClient.post(`user-relations/${relationId}/reject`).json(),
	);
}

export const UserLookupSchema = z
	.object({
		id: z.string().uuid(),
		username: z.string().min(1),
		label: z.string().min(1),
	})
	.strict();
export type UserLookup = z.infer<typeof UserLookupSchema>;
export const UserLookupListSchema = z.array(UserLookupSchema);

export async function searchUsers(
	query = "",
	take = 50,
): Promise<UserLookup[]> {
	return UserLookupListSchema.parse(
		await apiClient
			.get("users/search", { searchParams: { q: query, take: String(take) } })
			.json(),
	);
}
