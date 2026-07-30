// API contract — CATÁLOGO DE DISCIPLINAS (SportsCatalog · R12 alta-actividad).
//
//   GET /api/v1/sports-catalog/disciplines → SportDiscipline[] (lista plana)
//
// Lectura del catálogo real para que el FE pueda enviar `sportDisciplineId`
// verdaderos en el alta de actividad (gap señalado en la auditoría §5: SportsCatalog
// solo exponía metrics/volume en AppApi). Shape anclada a la spec
// R12-alta-actividad §IN: id, sportId, code, name (locale por defecto), isActive.
//
// 📍 VIVE EN `shared/` A PROPÓSITO. El catálogo deportivo es dato de REFERENCIA
// transversal: lo necesitan planning (alta de actividad), onboarding (elección de
// deportes), performance (zonas por deporte) y seasons. La regla B1 prohíbe que
// una feature importe de otra, así que mientras el contrato vivía en
// `features/planning/activities/` el resto de features no podía consumirlo — y de
// ahí las listas de deportes escritas a mano que no casan entre sí. Cualquier
// consumidor nuevo importa de `@/shared/sports-catalog`, nunca de la feature.
//
// ✅ Backend VERIFICADO 1:1 el 2026-07-28 contra el worktree tv-be-sports:
// src/Apps/AppApi/Endpoints/SportsCatalog/SportsCatalogDisciplinesEndpoints.cs
// (grupo /api/v1/sports-catalog, `RequireAuthorization`) devuelve un array plano
// de `AppDisciplineDto` con exactamente id/sportId/code/name/isActive en camelCase
// — sin campos de más ni de menos, sin sobre de paginación.
//
// ⚠️ Semántica REAL del backend (ListDisciplinesForApp.cs): `code` NO es un slug,
// se rellena con el nombre canónico de la disciplina (no existe columna de código),
// y `isActive` va hardcodeado a `true` (todavía no hay soft-delete). El fixture MSW
// usa slugs porque es el vocabulario con el que mapea el FE; al cablear contra real
// hay que confirmar qué llega en `code` antes de fiarse del mapeo.
//
// ⚠️ El catálogo de beta se cargó por CSV: los GUID no son predecibles y los
// nombres pueden diferir de los locales. El FE mapea SIEMPRE por `code` del
// catálogo real — nunca por GUID hardcodeado ni por literal local inventado.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const SportDisciplineSchema = z
  .object({
    /** Identificador de la disciplina en el catálogo (el que viaja en el alta). */
    id: z.string().uuid(),
    /**
     * Deporte padre en el catálogo. Guid serializado como string; el formato no se
     * valida a propósito (la spec solo fija `id` como uuid) — un matiz de
     * serialización no debe tumbar el selector entero.
     */
    sportId: z.string().min(1),
    /** Código estable del catálogo: la clave de mapeo del FE (nunca el GUID). */
    code: z.string().min(1),
    /** Nombre en el locale por defecto del catálogo. */
    name: z.string().min(1),
    isActive: z.boolean(),
  })
  .strict();
export type SportDiscipline = z.infer<typeof SportDisciplineSchema>;

/** La respuesta es un array directo de disciplinas. */
export const SportsDisciplinesResponseSchema = z.array(SportDisciplineSchema);
export type SportsDisciplinesResponse = z.infer<typeof SportsDisciplinesResponseSchema>;

/** GET sports-catalog/disciplines → disciplinas activas del catálogo real. */
export async function getSportsDisciplines(
  includeInactive: boolean,
): Promise<SportsDisciplinesResponse> {
  const response = await apiClient
    .get(
      'sports-catalog/disciplines',
      includeInactive ? { searchParams: { includeInactive: true } } : {},
    )
    .json();
  return SportsDisciplinesResponseSchema.parse(response);
}
