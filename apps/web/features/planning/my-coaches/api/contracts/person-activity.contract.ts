// API contract — QUÉ HA HECHO ESTA PERSONA SOBRE MÍ.
//
// ⚠️ FRONTEND-FIRST · GAP DE MODELO, NO DE PANTALLA ⚠️
//
// LA PREGUNTA QUE NO TIENE RESPUESTA HOY
//
// «¿Quién programó esta sesión?», «¿quién cambió el plan?», «¿quién anotó esta métrica?».
// Se barrió `features/**/api/contracts/**` y `shared/**` entero buscando cualquier rastro
// de autoría, y el resultado está en `docs/specs/PERSONAL_Y_TEAMS_ANALISIS.md` §4:
//
//   · `TrainingSessionSchema`, `SessionDetailSchema`, `CalendarEventSchema` → NADA. Ni
//     `createdBy`, ni `plannedBy`, ni `updatedBy`.
//   · `PlanVersionSummarySchema` → NADA. `activatePlan()` no registra actor.
//   · `ActivityResultViewSchema` → tiene `recordedAtUtc` y NO `recordedBy`.
//   · `SessionCommentSchema` → `authorName` y `authorRole`, pero SIN `authorId`: no es
//     atribuible ni enlazable.
//
// Lo único que existe es `assignedBy: string` en el widget de Inicio: un nombre de persona
// escrito a pelo, sin id, porque en el modelo de sesión no había dónde mirarlo. Es la
// prueba de que el producto ya echó de menos esto y lo parcheó mal.
//
// POR QUÉ ESTE CONTRATO EXISTE IGUALMENTE
//
// Porque la pantalla que lo necesita —la ficha de una persona en Personal— es construible
// hoy, y porque escribir la forma del dato es la única manera de encargarlo sin
// ambigüedad. El mock de al lado ES la especificación ejecutable: cuando el backend
// añada autoría a sesiones, versiones de plan y métricas, este endpoint se enchufa y la
// pantalla no cambia.
//
// POR QUÉ VIVE AQUÍ Y NO EN UNA FEATURE PROPIA
//
// Lo consume Personal, y una feature no puede importar de otra (guard B1). Teams querrá
// lo simétrico —«qué he hecho yo sobre este atleta»— y ese día el contrato sube a
// `shared/people/`. Hasta que haya DOS consumidores, subirlo sería inventar una capa
// compartida para un solo consumidor.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/**
 * QUIÉN hizo algo. Es `PersonRef` más el papel con el que actuó, porque la misma persona
 * puede tocar tu plan como entrenadora y anotarte una métrica como fisio, y al leer el
 * registro esa diferencia importa.
 *
 * `siku` y `system` están en la lista a propósito: el asistente programa sesiones y el
 * sistema activa planes. Un registro de autoría que sólo contemple personas obliga a
 * mentir —o a dejar huecos— justo en las entradas que más extrañan al usuario («yo no
 * puse eso»).
 */
export const AuthorRefSchema = z
  .object({
    personId: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable().default(null),
    kind: z.enum(['coach', 'assistant_coach', 'athlete', 'staff', 'system', 'siku']),
  })
  .strict();
export type AuthorRef = z.infer<typeof AuthorRefSchema>;

/**
 * QUÉ hizo. Cerrado, no texto libre: es lo que permite agrupar («3 sesiones programadas»)
 * y filtrar («enséñame sólo las lecturas de mi salud»).
 *
 * `access.read` es la entrada más importante de todas y la que hoy no existe en ningún
 * sitio: la fila de un coach dice «Tocó tu plan hace 16 h» —que es una ESCRITURA— y nunca
 * dice «miró tu peso». Sobre los ámbitos sensibles (`SENSITIVE_SCOPES`, salud) el backend
 * está obligado a registrar quién accedió y cuándo; esto es dónde se enseña.
 */
export const AuthoredActionSchema = z.enum([
  'session.created',
  'session.updated',
  'session.deleted',
  'plan.version.activated',
  'metric.recorded',
  'access.read',
]);
export type AuthoredAction = z.infer<typeof AuthoredActionSchema>;

export const AuthoredChangeSchema = z
  .object({
    id: z.string().min(1),
    actor: AuthorRefSchema,
    action: AuthoredActionSchema,
    /**
     * Cómo se llama lo que tocó, YA legible: «Series 6×800 Z4 · mar 12 ago». El id suelto
     * no sirve para nada en una lista que se lee de un vistazo, y resolverlo en el cliente
     * obligaría a pedir la sesión, el plan o la métrica una por una.
     */
    resourceLabel: z.string().min(1),
    /** Adónde lleva la fila. `null` cuando el recurso ya no existe (una sesión borrada). */
    resourceHref: z.string().min(1).nullable(),
    /** En qué temporada pasó. `null` en lo que no cuelga de una (una lectura de salud). */
    seasonId: z.string().min(1).nullable(),
    seasonName: z.string().min(1).nullable(),
    atUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type AuthoredChange = z.infer<typeof AuthoredChangeSchema>;

export const PersonActivityResponseSchema = z
  .object({
    entries: z.array(AuthoredChangeSchema),
    /**
     * `true` cuando hay más de lo que cabe en la página. La ficha de una persona con dos
     * años de relación tiene cientos de entradas y no se pueden traer todas para enseñar
     * las diez últimas.
     */
    hasMore: z.boolean().default(false),
  })
  .strict();
export type PersonActivityResponse = z.infer<typeof PersonActivityResponseSchema>;

/**
 * GET people/{personId}/activity → qué ha hecho esa persona sobre mí.
 *
 * `seasonId` acota a una temporada; sin él, todo. El límite por defecto es corto a
 * propósito: esto se abre para responder «¿qué ha tocado últimamente?», no para auditar.
 */
export async function getPersonActivity(
  personId: string,
  options: { seasonId?: string; limit?: number } = {},
): Promise<PersonActivityResponse> {
  const search = new URLSearchParams();
  if (options.seasonId) search.set('seasonId', options.seasonId);
  if (options.limit) search.set('limit', String(options.limit));
  const query = search.toString();
  const response = await apiClient
    .get(`people/${personId}/activity${query ? `?${query}` : ''}`)
    .json();
  return PersonActivityResponseSchema.parse(response);
}
