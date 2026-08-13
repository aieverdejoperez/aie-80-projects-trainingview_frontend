// GET /api/siku/admin/usage/users?days=7&limit=20 — top de usuarios por output tokens
// (quién gasta el presupuesto). user_id es el UUID opaco del JWT: la re-identificación
// (nombre/email) la hace el back-office cruzando con su propia lista de usuarios.

import { getTopUsers } from "../../_lib/admin-queries";
import { adminGuard, jsonError } from "../../_lib/guard";
import { UsageUsersParamsSchema, parseSearchParams } from "../../_lib/params";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
	const guard = await adminGuard(request);
	if (guard instanceof Response) return guard;

	const params = parseSearchParams(
		UsageUsersParamsSchema,
		new URL(request.url).searchParams,
	);
	if (!params.ok) return jsonError(params.message, 400);

	try {
		const users = await getTopUsers(
			guard.pool,
			params.data.days,
			params.data.limit,
		);
		return Response.json({ users });
	} catch (err) {
		console.error(
			"[siku] admin/usage/users falló:",
			err instanceof Error ? err.message : err,
		);
		return jsonError("Error leyendo el uso por usuario", 503);
	}
}
