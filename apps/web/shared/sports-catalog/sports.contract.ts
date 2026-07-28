// API contract — CATÁLOGO DE DEPORTES (SportsCatalog).
//
//   GET /api/v1/sports-catalog/sports → Sport[] (lista plana)
//
// El nivel padre del catálogo: `sports-catalog/disciplines` cuelga de aquí vía
// `sportId`. Es el dato que deben consumir TODAS las pantallas que hoy llevan una
// lista de deportes escrita a mano (onboarding, performance, editor de sesiones):
// esas listas no coinciden entre sí ni con el catálogo real, y ese es exactamente
// el gap que este módulo compartido viene a cerrar.
//
// ✅ Backend VERIFICADO 1:1 el 2026-07-28 contra el worktree tv-be-sports:
// src/Apps/AppApi/Endpoints/SportsCatalog/SportsCatalogSportsEndpoints.cs
// (`MapGet("/sports")` sobre el grupo /api/v1/sports-catalog, `RequireAuthorization`)
// devuelve `List<AppSportDto>` — array JSON pelado, sin sobre de paginación — con
// `[JsonPropertyName]` explícito en los cuatro campos: id (Guid), code (string),
// name (string), isActive (bool). Ni uno de más ni uno de menos. Orden: name, id.
//
// ⚠️ Semántica REAL del backend (ListSportsForApp.cs): `code` NO es un slug — se
// rellena con el nombre canónico del deporte, porque no existe columna de código;
// `name` es la traducción en el locale activo con fallback al canónico; e
// `isActive` va hardcodeado a `true` (aún no hay flag de baja lógica). El fixture
// MSW usa slugs estables (swimming, running, trail…) porque es el vocabulario con
// el que mapea el FE. Antes de cablear una pantalla contra el catálogo real hay que
// confirmar qué llega en `code`: si son nombres canónicos, el mapeo por código
// necesita normalización, no comparación literal.
//
// ENDURECIDO strict-by-default (mismo patrón que sports-disciplines.contract.ts).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

export const SportSchema = z
  .object({
    /** Identificador del deporte en el catálogo (el `sportId` de las disciplinas). */
    id: z.string().uuid(),
    /** Código estable del catálogo: la clave de mapeo del FE (nunca el GUID). */
    code: z.string().min(1),
    /** Nombre en el locale activo del catálogo (fallback al canónico). */
    name: z.string().min(1),
    isActive: z.boolean(),
  })
  .strict();
export type Sport = z.infer<typeof SportSchema>;

/** La respuesta es un array directo de deportes. */
export const SportsResponseSchema = z.array(SportSchema);
export type SportsResponse = z.infer<typeof SportsResponseSchema>;

/** GET sports-catalog/sports → deportes del catálogo real. */
export async function getSports(): Promise<SportsResponse> {
  const response = await apiClient.get('sports-catalog/sports').json();
  return SportsResponseSchema.parse(response);
}
