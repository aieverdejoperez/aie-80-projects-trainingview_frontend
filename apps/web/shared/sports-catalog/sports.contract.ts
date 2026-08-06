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
// 🎨 `colorHex` es el QUINTO campo y el backend YA LO SIRVE. Verificado campo a campo
// el 2026-07-28 contra tv-be-color: `AppSportDto` lo declara como
// `[JsonPropertyName("colorHex")] string? ColorHex` — nullable —, lo rellena
// `ListSportsForApp` desde `sport.ColorHex`, y `SportColor` lo valida y lo persiste
// como `#RRGGBB` NORMALIZADO A MAYÚSCULAS (la caja se normaliza al guardar
// precisamente para que el FE no tenga que comparar sin distinguir mayúsculas).
//
// Las DISCIPLINAS no llevan color: `AppDisciplineDto` sigue con
// id/sportId/code/name/isActive. Una disciplina hereda el color de su deporte padre.
//
// ⚠️ Semántica REAL del backend (ListSportsForApp.cs), al 2026-07-29:
//   · `code` SÍ es un slug y sale de su columna, derivado del nombre en ESPAÑOL
//     (ciclismo, natacion, trailrunning…). El mapeo del FE lo normaliza igualmente
//     (`normalizeSportCode`), que replica el `CatalogCode.Slugify` del backend.
//   · `name` es la traducción en el locale de la petición (cabecera X-TV-Locale),
//     con la cadena de respaldo del catálogo y fallback al nombre canónico.
//   · `isActive` sale de la columna `is_active` y significa "SE PUEDE ELEGIR". Por
//     defecto este endpoint solo devuelve activos, así que llega siempre a `true`;
//     con `?includeInactive=true` es el campo que separa lo elegible de lo que solo
//     sirve para leer el histórico. Ver `CatalogScope` en use-sports-catalog.ts.
// El fixture MSW conserva además slugs en inglés (swimming, running, trail…) porque
// era el vocabulario anterior del FE y el mapa de pictogramas sigue aceptándolos.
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
     * El backend lo sirve como `string?` y su formato es `#RRGGBB` en mayúsculas.
     * `null` es un valor legítimo y frecuente: un deporte puede no tener color
     * asignado (el alta lo admite omitido), y entonces se pinta neutro.
     *
     * Lleva `.default(null)` en vez de ser requerido A PROPÓSITO: el schema es
     * `.strict()` y beta puede ir por detrás del backend en cualquier despliegue
     * dado. Si el campo no viniera, exigirlo tumbaría el parseo del catálogo entero
     * —y con él las pantallas de deporte— por un dato que es solo de presentación.
     * El tipo de salida es `string | null` igualmente, así que nadie aguas abajo
     * tiene que tratar el caso "ausente" por separado.
     */
    colorHex: z.string().nullable().default(null),
    type: z.enum(['Deportiva', 'Generica', 'Profesional']).default('Deportiva'),
  })
  .strict();
export type Sport = z.infer<typeof SportSchema>;

/** La respuesta es un array directo de deportes. */
export const SportsResponseSchema = z.array(SportSchema);
export type SportsResponse = z.infer<typeof SportsResponseSchema>;

/** GET sports-catalog/sports → deportes del catálogo real. */
export async function getSports(includeInactive: boolean): Promise<SportsResponse> {
  const response = await apiClient
    .get(
      'sports-catalog/sports',
      includeInactive ? { searchParams: { includeInactive: true } } : {},
    )
    .json();
  return SportsResponseSchema.parse(response);
}
