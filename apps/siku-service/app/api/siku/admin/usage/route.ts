// GET /api/siku/admin/usage?days=30 — agregado diario del usage_ledger (tokens,
// turnos, cache hits, desglose por modelo) para las gráficas del panel.

import { getUsageByDay } from "../_lib/admin-queries";
import { adminGuard, jsonError } from "../_lib/guard";
import { UsageParamsSchema, parseSearchParams } from "../_lib/params";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
	const guard = await adminGuard(request);
	if (guard instanceof Response) return guard;

	const params = parseSearchParams(
		UsageParamsSchema,
		new URL(request.url).searchParams,
	);
	if (!params.ok) return jsonError(params.message, 400);

	try {
		const days = await getUsageByDay(guard.pool, params.data.days);
		return Response.json({ days });
	} catch (err) {
		console.error(
			"[siku] admin/usage falló:",
			err instanceof Error ? err.message : err,
		);
		return jsonError("Error leyendo el uso", 503);
	}
}
