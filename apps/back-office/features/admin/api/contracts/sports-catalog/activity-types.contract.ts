import { apiClient } from "@shared/api";
import { z } from "zod";
import { readBackofficeJson } from "../api-error";
import { CatalogCodeSchema, GROUP } from "./shared";

// ── Activity Types ──────────────────────────────────────────────────────────
export const ActivityTypeSchema = z
	.object({
		id: z.string().uuid(),
		name: z.string(),
		code: z.string(),
		isActive: z.boolean().default(true),
	})
	.strict();
export type ActivityType = z.infer<typeof ActivityTypeSchema>;

export async function fetchActivityTypes(): Promise<ActivityType[]> {
	const response = await apiClient.get(`${GROUP}/activity-types`, {
		throwHttpErrors: false,
	});

	const payload = await readBackofficeJson<unknown>(
		response,
		"No se pudieron cargar los tipos de actividad.",
		"No tienes permisos para ver los tipos de actividad.",
	);

	return z.array(ActivityTypeSchema).parse(payload);
}

export const CreateActivityTypeRequestSchema = z
	.object({
		name: z.string().trim().min(1, "El nombre es obligatorio"),
		code: CatalogCodeSchema,
	})
	.strict();
export type CreateActivityTypeRequest = z.infer<
	typeof CreateActivityTypeRequestSchema
>;

export const UpdateActivityTypeRequestSchema = CreateActivityTypeRequestSchema.extend(
	{
		id: z.string().uuid(),
	},
).strict();
export type UpdateActivityTypeRequest = z.infer<
	typeof UpdateActivityTypeRequestSchema
>;

export async function createActivityType(
	request: CreateActivityTypeRequest,
): Promise<void> {
	const response = await apiClient.post(`${GROUP}/activity-types`, {
		json: request,
		throwHttpErrors: false,
	});

	await readBackofficeJson(
		response,
		"No se pudo crear el tipo de actividad.",
		"No tienes permisos para crear tipos de actividad.",
	);
}

export async function updateActivityType(
	request: UpdateActivityTypeRequest,
): Promise<void> {
	const { id, ...data } = request;
	const response = await apiClient.put(`${GROUP}/activity-types/${id}`, {
		json: data,
		throwHttpErrors: false,
	});

	await readBackofficeJson(
		response,
		"No se pudo actualizar el tipo de actividad.",
		"No tienes permisos para actualizar tipos de actividad.",
	);
}

export async function setActivityTypeActive(
	id: string,
	isActive: boolean,
): Promise<void> {
	const response = await apiClient.put(`${GROUP}/activity-types/${id}/active`, {
		json: isActive,
		throwHttpErrors: false,
	});

	await readBackofficeJson(
		response,
		"No se pudo cambiar el estado del tipo de actividad.",
		"No tienes permisos para editar tipos de actividad.",
	);
}
