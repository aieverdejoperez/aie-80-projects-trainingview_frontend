import { getApiBaseUrl } from "@/lib/api/base-url";
import { http, HttpResponse } from "msw";
import {
	findSeason,
	getPlan,
	getPlanVisibility,
	getSeasonVisibility,
	setPlanVisibility,
} from "./_seasons-store";

const API = getApiBaseUrl();

function readVisibility(planificationId: string) {
	const plan = getPlan(planificationId);
	if (!plan || !findSeason(plan.season_id)) return undefined;
	const configuredIsPublic = getPlanVisibility(planificationId) ?? null;
	const effectiveIsPublic =
		configuredIsPublic ?? getSeasonVisibility(plan.season_id) ?? false;
	return { configuredIsPublic, effectiveIsPublic };
}

const wire = (
	planificationId: string,
	configuredIsPublic: boolean | null,
	effectiveIsPublic: boolean,
) => ({
	planification_id: planificationId,
	configured_is_public: configuredIsPublic,
	effective_is_public: effectiveIsPublic,
});

export const planificationVisibilityHandlers = [
	http.get(`${API}/planification/:id/visibility`, ({ params }) => {
		const planificationId = String(params.id);
		const result = readVisibility(planificationId);
		return result
			? HttpResponse.json(
					wire(
						planificationId,
						result.configuredIsPublic,
						result.effectiveIsPublic,
					),
				)
			: HttpResponse.json(
					{ errorCode: "planification_not_found" },
					{ status: 404 },
				);
	}),
	http.put(
		`${API}/planification/:id/visibility`,
		async ({ params, request }) => {
			const body = (await request.json()) as { is_public?: unknown };
			if (body.is_public !== null && typeof body.is_public !== "boolean") {
				return HttpResponse.json(
					{ errorCode: "visibility_invalid" },
					{ status: 400 },
				);
			}
			const planificationId = String(params.id);
			const result = readVisibility(planificationId);
			if (!result)
				return HttpResponse.json(
					{ errorCode: "planification_not_found" },
					{ status: 404 },
				);
			setPlanVisibility(planificationId, body.is_public as boolean | null);
			const next = readVisibility(planificationId)!;
			return HttpResponse.json(
				wire(planificationId, next.configuredIsPublic, next.effectiveIsPublic),
			);
		},
	),
];
