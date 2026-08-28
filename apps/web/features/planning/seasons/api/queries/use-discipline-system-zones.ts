"use client";

import { useQuery } from "@tanstack/react-query";

import {
	type DisciplineSystemZones,
	getDisciplineSystemZones,
} from "../contracts/discipline-system-zones.contract";

/**
 * Zonas de intensidad del catálogo del sistema para una disciplina.
 *
 * Se usa como FALLBACK en el `SessionZonePicker` cuando el atleta no tiene la
 * disciplina configurada en su perfil. Evita que se muestre el fallback
 * hardcodeado ['Z1', 'Z2', 'Z3'].
 *
 * @param disciplineId  UUID de la disciplina. Null/undefined desactiva la query.
 * @param options.enabled  Control adicional de habilitación. Por defecto se
 *   activa sólo cuando `disciplineId` tiene valor.
 */
export function useDisciplineSystemZonesQuery(
	disciplineId: string | null | undefined,
	options?: { enabled?: boolean },
) {
	return useQuery<DisciplineSystemZones | null>({
		queryKey: [
			"sports-catalog",
			"disciplines",
			disciplineId,
			"intensity-zones",
		] as const,
		queryFn: () => getDisciplineSystemZones(disciplineId as string),
		enabled: Boolean(disciplineId) && (options?.enabled ?? true),
		staleTime: 5 * 60 * 1000, // Las zonas del catálogo cambian rara vez.
		retry: 1,
	});
}
