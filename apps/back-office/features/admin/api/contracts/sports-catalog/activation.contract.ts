import { apiClient } from "@shared/api";
import { z } from "zod";
import { readBackofficeJson } from "../api-error";
import { CatalogCodeSchema, GROUP } from "./shared";

// ── Baja y reactivación de entradas de catálogo ─────────────────────────────
// Un único cuerpo `{ isActive }` para las dos entidades: `false` da de baja,
// `true` reactiva. La operación es idempotente y reversible.
export const SetCatalogEntryActiveRequestSchema = z
	.object({
		isActive: z.boolean(),
	})
	.strict();
export type SetCatalogEntryActiveRequest = z.infer<
	typeof SetCatalogEntryActiveRequestSchema
>;

/**
 * No devolvemos la entidad actualizada a propósito: el endpoint todavía se está
 * implementando en el backend y atarnos a la forma de su respuesta haría fallar la
 * pantalla por un detalle de serialización. El estado de verdad se relee del listado
 * (`reload()`), igual que hace `deleteMetric`.
 */
async function setCatalogEntryActive(
	path: string,
	isActive: boolean,
	fallbackMessage: string,
	forbiddenMessage: string,
): Promise<void> {
	const body = SetCatalogEntryActiveRequestSchema.parse({ isActive });
	const response = await apiClient.put(path, {
		json: body,
		throwHttpErrors: false,
	});
	await readBackofficeJson<unknown>(
		response,
		fallbackMessage,
		forbiddenMessage,
	);
}

export function setSportActive(id: string, isActive: boolean): Promise<void> {
	return setCatalogEntryActive(
		`${GROUP}/sports/${id}/active`,
		isActive,
		isActive
			? "No se pudo reactivar el deporte."
			: "No se pudo dar de baja el deporte.",
		"No tienes permisos para cambiar el estado de los deportes.",
	);
}

export function setDisciplineActive(
	id: string,
	isActive: boolean,
): Promise<void> {
	return setCatalogEntryActive(
		`${GROUP}/disciplines/${id}/active`,
		isActive,
		isActive
			? "No se pudo reactivar la disciplina."
			: "No se pudo dar de baja la disciplina.",
		"No tienes permisos para cambiar el estado de las disciplinas.",
	);
}
