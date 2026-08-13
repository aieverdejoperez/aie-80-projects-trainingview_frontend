// useAuthMeQuery — TanStack Query hook para GET /auth/me.
//
// Migrado de `lib/api/queries/auth-me.query.ts` en TV-528.

import { type QueryClient, useQuery } from "@tanstack/react-query";

import { type AuthCurrentUser, currentUserRequest } from "../contracts";

export const AUTH_ME_QUERY_KEY = ["auth", "me"] as const;

export function useAuthMeQuery() {
	return useQuery({
		queryKey: AUTH_ME_QUERY_KEY,
		queryFn: currentUserRequest,
		staleTime: 60 * 1000,
	});
}

export async function prefetchAuthMe(queryClient: QueryClient): Promise<void> {
	await queryClient.prefetchQuery({
		queryKey: AUTH_ME_QUERY_KEY,
		queryFn: currentUserRequest,
		staleTime: 60 * 1000,
	});
}

export function getAuthDisplayName(
	user: AuthCurrentUser | null | undefined,
): string {
	return (
		user?.username?.trim() ||
		user?.email?.trim() ||
		user?.display_name?.trim() ||
		"Usuario"
	);
}
