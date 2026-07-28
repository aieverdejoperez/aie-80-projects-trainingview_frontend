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
// 🎨 `colorHex` es el QUINTO campo, y a fecha de 2026-07-28 el backend AÚN NO LO
// SIRVE (re-verificado campo a campo contra el worktree tv-be-color: no hay columna,
// ni propiedad en la entidad, ni miembro en el DTO). Se ancla aquí porque el color de
// un deporte es dato de catálogo, no decisión del FE — ver el comentario del campo.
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
    /**
     * Color de identidad del deporte, servido por el catálogo. El FE NO decide
     * colores de deporte: tiñe el pictograma con este valor y, si no lo hay, pinta
     * neutro (ver `sport-presentation.ts`).
     *
     * ⚠️ TODAVÍA NO LO SIRVE EL BACKEND. Verificado el 2026-07-28 contra
     * `tv-be-color`: no existe ni la columna, ni el campo en `Sport`/`SportRow`, ni
     * en `AppSportDto`. Por eso lleva `.default(null)` y NO es requerido: el schema
     * es `.strict()`, y exigir un campo que el endpoint real no manda tumbaría el
     * catálogo entero en beta. En cuanto el backend lo publique, esto ya lo acepta
     * sin tocar nada; endurecerlo a requerido es un cambio de una línea entonces.
     * Formato esperado (precedente del repo, zonas de intensidad): `#RRGGBB`.
     */
    colorHex: z.string().nullable().default(null),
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
