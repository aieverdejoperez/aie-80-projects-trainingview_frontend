// API contract — acciones de TEMPORADA (borrar / duplicar / cambiar estado).
// Diseño Figma 16059-8602: cada card del listado ofrece borrar, duplicar y
// archivar/cambiar de estado. Operan sobre la entidad Season (doctrina
// Temporada≠Planificación); duplicar clona la temporada Y sus planificaciones.
//
// AppApi y el mock MSW comparten casing snake_case y validación strict en req/res.
//
// Rutas (prefijo `season/`, alineadas con list/detail/create):
//   DELETE season/:id            → { ok: true } (borra temporada + sus planes, cascada)
//   POST   season/:id/duplicate  → Season duplicado (con planes clonados; la
//                                  respuesta es el Season, no los árboles)
//   PATCH  season/:id/status     → Season con el status actualizado

import { apiClient } from "@/lib/api/client";
import { z } from "zod";

import { PlanningStatusSchema, SeasonSchema } from "./_shared";

export const UpdateSeasonRequestSchema = SeasonSchema.pick({
	name: true,
	sport_id: true,
	start_date: true,
	end_date: true,
	objectives: true,
	athlete_id: true,
	athlete_name: true,
	group_id: true,
	group_name: true,
});
export type UpdateSeasonRequest = z.infer<typeof UpdateSeasonRequestSchema>;

export async function updateSeason(
	id: string,
	body: UpdateSeasonRequest,
): Promise<z.infer<typeof SeasonSchema>> {
	const parsed = UpdateSeasonRequestSchema.parse(body);
	const response = await apiClient
		.patch(`season/${id}`, { json: parsed })
		.json();
	return SeasonSchema.parse(response);
}

// ─── DELETE season/:id ────────────────────────────────────────────────
export const DeleteSeasonResponseSchema = z
	.object({ ok: z.literal(true) })
	.strict();
export type DeleteSeasonResponse = z.infer<typeof DeleteSeasonResponseSchema>;

export async function deleteSeason(id: string): Promise<DeleteSeasonResponse> {
	const response = await apiClient.delete(`season/${id}`).json();
	return DeleteSeasonResponseSchema.parse(response);
}

// ─── POST season/:id/duplicate ────────────────────────────────────────
// Devuelve el Season duplicado (nuevo id, nombre "… (copia)", status borrador).
// El backend clona también las planificaciones; `active_planning_id` apunta a
// la copia de la que estaba activa.
export const DuplicateSeasonResponseSchema = SeasonSchema;
export type DuplicateSeasonResponse = z.infer<
	typeof DuplicateSeasonResponseSchema
>;

export async function duplicateSeason(
	id: string,
): Promise<DuplicateSeasonResponse> {
	const response = await apiClient.post(`season/${id}/duplicate`).json();
	return DuplicateSeasonResponseSchema.parse(response);
}

// ─── PATCH season/:id/status ──────────────────────────────────────────
// Cambio rápido de estado desde la card (archivar, activar, marcar completada…).
export const SetSeasonStatusRequestSchema = z
	.object({ status: PlanningStatusSchema })
	.strict();
export type SetSeasonStatusRequest = z.infer<
	typeof SetSeasonStatusRequestSchema
>;

export const SetSeasonStatusResponseSchema = SeasonSchema;
export type SetSeasonStatusResponse = z.infer<
	typeof SetSeasonStatusResponseSchema
>;

export async function setSeasonStatus(
	id: string,
	status: SetSeasonStatusRequest["status"],
): Promise<SetSeasonStatusResponse> {
	const parsed = SetSeasonStatusRequestSchema.parse({ status });
	const response = await apiClient
		.patch(`season/${id}/status`, { json: parsed })
		.json();
	return SetSeasonStatusResponseSchema.parse(response);
}

// ─── POST season/:id/request-access ───────────────────────────────────
export const RequestSeasonAccessResponseSchema = z
	.object({ ok: z.boolean() })
	.strict();
export type RequestSeasonAccessResponse = z.infer<
	typeof RequestSeasonAccessResponseSchema
>;

export async function requestSeasonAccess(
	id: string,
): Promise<RequestSeasonAccessResponse> {
	const response = await apiClient
		.post(`training/seasons/${id}/request-access`)
		.json();
	return RequestSeasonAccessResponseSchema.parse(response);
}

// ─── GET seasons/by-suffix/:suffix/status ─────────────────────────────
export const CheckSeasonSuffixResponseSchema = z
	.object({
		exists: z.boolean(),
		seasonId: z.string().uuid().nullable(),
	})
	.strict();
export type CheckSeasonSuffixResponse = z.infer<
	typeof CheckSeasonSuffixResponseSchema
>;

export async function checkSeasonBySuffix(
	suffix: string,
): Promise<CheckSeasonSuffixResponse> {
	const response = await apiClient
		.get(`training/seasons/by-suffix/${suffix}/status`)
		.json();
	return CheckSeasonSuffixResponseSchema.parse(response);
}
