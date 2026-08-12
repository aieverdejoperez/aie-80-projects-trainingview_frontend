// GET /api/siku/admin/feedback?weeks=8 — feedback agregado por semana/superficie/kind
// (vista siku_feedback_weekly, migración 008). Ratios accepted/rejected/rating del
// autolearning, sin exponer eventos individuales.

import { getFeedbackWeekly } from "../_lib/admin-queries";
import { adminGuard, jsonError } from "../_lib/guard";
import { FeedbackParamsSchema, parseSearchParams } from "../_lib/params";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
	const guard = await adminGuard(request);
	if (guard instanceof Response) return guard;

	const params = parseSearchParams(
		FeedbackParamsSchema,
		new URL(request.url).searchParams,
	);
	if (!params.ok) return jsonError(params.message, 400);

	try {
		const rows = await getFeedbackWeekly(guard.pool, params.data.weeks);
		return Response.json({ rows });
	} catch (err) {
		console.error(
			"[siku] admin/feedback falló:",
			err instanceof Error ? err.message : err,
		);
		return jsonError("Error leyendo el feedback", 503);
	}
}
