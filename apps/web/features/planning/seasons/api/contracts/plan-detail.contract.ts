// API contract — GET/PATCH /api/plan/:planId
//
// Detalle COMPLETO de una PLANIFICACIÓN: la jerarquía entera de periodización
// (Planning → Macrocycle → Mesocycle → Microcycle → Day → Session).
//
// Doctrina Temporada≠Planificación (SEASON_PLANNING_MODEL.md): el árbol es de
// la Planificación (versionada, N por temporada), NO de la Temporada. Por eso
// la ruta es `plan/:planId` (antes vivía en `season/:id`, semánticamente mal).
// La planificación ACTIVA de una temporada se obtiene sin conocer su id vía
// GET season/:seasonId/plan/active (plan-versions.contract.ts).
//
// AppApi y el mock MSW implementan este contrato snake_case de TrainingPlanning.
//
// Rutas:
//   GET   plan/:planId  → PlanningSchema (árbol completo)
//   PATCH plan/:planId  → PlanningSchema (guarda la edición del árbol)

import { apiClient } from "@/lib/api/client";
import {
	SELF,
	type Subject,
	subjectSearchParams,
} from "@/lib/coaching/subject";
import type { z } from "zod";

import { PlanningSchema } from "./_shared";

// ─── GET plan/:planId ─────────────────────────────────────────────────
// La respuesta es la planificación COMPLETA con toda su jerarquía anidada.
export const PlanDetailResponseSchema = PlanningSchema;
export type PlanDetailResponse = z.infer<typeof PlanDetailResponseSchema>;

// El `subject` acompaña a la lectura aunque el `planId` ya sea único: es lo que
// permite al backend AUTORIZAR (¿este entrenador gestiona a este atleta?) sin
// deducirlo del plan, y lo que hace que el mock pueda servir el árbol derivado del
// atleta en un deep-link. Omitirlo = el plan del usuario autenticado, como siempre.
export async function getPlanDetail(
	planId: string,
	subject: Subject = SELF,
): Promise<PlanDetailResponse> {
	const searchParams = subjectSearchParams(subject);
	const response = await apiClient
		.get(
			`plan/${planId}`,
			Object.keys(searchParams).length > 0 ? { searchParams } : undefined,
		)
		.json();
	return PlanDetailResponseSchema.parse(response);
}

// ─── PATCH plan/:planId ───────────────────────────────────────────────
// PATCH PARCIAL: solo viajan los campos que cambian (un rename manda `{name}`;
// guardar el árbol manda `{macrocycles}`). El servidor conserva lo omitido —
// omitir `macrocycles` NUNCA borra el árbol. Quedan fuera los campos de
// servidor (`id` viaja en la URL; `updated_at` lo fija el backend; `season_id`
// es inmutable — un plan no cambia de temporada).
export const PlanUpdateRequestSchema = PlanningSchema.omit({
	id: true,
	updated_at: true,
	season_id: true,
}).partial();
export type PlanUpdateRequest = z.infer<typeof PlanUpdateRequestSchema>;

export async function updatePlan(
	planId: string,
	body: PlanUpdateRequest,
): Promise<PlanDetailResponse> {
	const response = await apiClient
		.patch(`plan/${planId}`, { json: body })
		.json();
	return PlanDetailResponseSchema.parse(response);
}
