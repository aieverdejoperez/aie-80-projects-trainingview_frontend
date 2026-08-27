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

/**
 * El `code` de un deporte del catálogo — el slug en minúsculas con guiones
 * (`ciclismo`, `trailrunning`, `ciclismo-indoor`).
 *
 * VIVE AQUÍ Y NO EN UNA FEATURE. Estaba escrito dentro de
 * `features/onboarding/api/contracts/_shared.ts`, y `features/performance` lo importaba
 * de allí: eso es un import entre features, que el guard B1 prohíbe — y lo estaba
 * rechazando, o sea que TODO push del repo fallaba por ello, tocara el blog o no.
 *
 * Y el sitio correcto era éste desde el principio: su propio mensaje de error dice
 * «debe ser un `code` del catálogo deportivo». El onboarding lo reexporta para no
 * romper a sus consumidores.
 */
export const SportCodeSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'debe ser un `code` del catálogo deportivo');
export type SportCode = z.infer<typeof SportCodeSchema>;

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
    type: z.preprocess(
      (val) => {
        if (typeof val === 'number') {
          if (val === 0) return 'Deportiva';
          if (val === 1) return 'Generica';
          if (val === 2) return 'Profesional';
        }
        if (typeof val === 'string') {
          const lower = val.toLowerCase().trim();
          if (lower === 'profesional' || lower === '2') return 'Profesional';
          if (lower === 'generica' || lower === '1') return 'Generica';
          if (lower === 'deportiva' || lower === '0') return 'Deportiva';
        }
        return val;
      },
      z.enum(['Deportiva', 'Generica', 'Profesional']).default('Deportiva'),
    ),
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
