// API contract — QUÉ HA HECHO CADA MIEMBRO DEL EQUIPO.
//
// ⚠️ FRONTEND-FIRST · GAP DE MODELO, NO DE PANTALLA ⚠️
//
// Es el simétrico de `my-coaches/api/contracts/person-activity.contract.ts`. Allí la
// pregunta es «¿qué ha hecho esta persona SOBRE MÍ?» (la mira un atleta); aquí es «¿qué
// ha hecho esta persona EN MI EQUIPO?» (la mira quien lleva la temporada). Misma forma
// de dato, misma lista cerrada de acciones, mismo hueco de backend:
//
//   · `TrainingSessionSchema`, `SessionDetailSchema`, `CalendarEventSchema` → sin autor.
//   · `PlanVersionSummarySchema` → sin actor.
//   · `ActivityResultViewSchema` → `recordedAtUtc` y NO `recordedBy`.
//   · `SessionCommentSchema` → `authorName` sin `authorId`: no atribuible.
//
// Por eso la pantalla NO puede decir «no ha hecho nada» cuando la lista viene vacía: lo
// que falta es el REGISTRO, no la actividad. El estado vacío lo dice con esas palabras
// (`activity_empty_*`), igual que en la ficha de R014.
//
// POR QUÉ NO SE IMPORTA EL CONTRATO DE `my-coaches` Y POR QUÉ TAMPOCO SUBE A `shared/`
//
// Lo primero lo impide el guard B1: una feature no importa de otra. Lo segundo es una
// decisión, no un olvido: el contrato de al lado ya dejó escrito que el día que hubiera
// DOS consumidores esto subiría a `shared/people/`. Ese día ha llegado — pero mover el
// de `my-coaches` es tocar una feature que hoy está en obras, y hacerlo a medias dejaría
// dos fuentes de verdad conviviendo, que es peor que dos copias declaradas. Queda
// anotado aquí: **el siguiente que toque las dos features a la vez las funde en
// `shared/people/`**, y ninguna pantalla se entera porque las dos formas son la misma.
//
// LA DIFERENCIA REAL CON EL DE `my-coaches`, Y ES LA QUE IMPORTA
//
// Allí el ámbito viaja aplanado (`seasonId` + `seasonName` sueltos). Aquí viaja como
// `TeamScope`, el MISMO tipo con el que ya se sella cada `TeamTask` de esta pantalla. No
// es cosmética: `TeamScope` obliga por `refine` a que un ámbito de temporada diga a qué
// temporada, y distingue «esto pasó en la temporada que estás mirando» de «esto vale
// para todo el equipo». Una entrada de registro sin ámbito, enseñada bajo el título de
// una temporada, es exactamente la mentira que R014 pagó y que `TeamScope` existe para
// impedir.

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';
import { TeamScopeSchema } from './my-team.contract';

/**
 * QUIÉN hizo algo. Es la persona MÁS el papel con el que actuó, porque la misma persona
 * puede programarte una sesión como coach asistente y anotarte una métrica como fisio, y
 * al leer el registro esa diferencia importa.
 *
 * `siku` y `system` están a propósito: el asistente programa sesiones y el sistema activa
 * planes. Un registro que sólo contemple personas obliga a atribuirle a alguien algo que
 * no hizo — el «yo no puse eso» — justo en las entradas que más extrañan al usuario.
 */
export const TeamActorRefSchema = z
  .object({
    personId: z.string().min(1),
    name: z.string().min(1),
    avatarUrl: z.string().url().nullable().default(null),
    kind: z.enum(['coach', 'assistant_coach', 'athlete', 'staff', 'system', 'siku']),
  })
  .strict();
export type TeamActorRef = z.infer<typeof TeamActorRefSchema>;

/**
 * QUÉ hizo. Cerrado, no texto libre: es lo que permite agrupar y filtrar, y lo que
 * impide que cada backend invente su verbo.
 *
 * Misma lista que `AuthoredAction` en R014, `access.read` incluido. La lectura es la
 * entrada que hoy no existe en ningún sitio y la que más falta hace: el roster sabe
 * decir «última actividad hace 5 d» —un instante sin sujeto ni objeto— y no sabe decir
 * «miró la ficha de tu atleta». Sobre los ámbitos sensibles el backend está obligado a
 * registrar quién accedió; esto es dónde se enseña.
 */
export const TeamMemberActionSchema = z.enum([
  'session.created',
  'session.updated',
  'session.deleted',
  'plan.version.activated',
  'metric.recorded',
  'access.read',
]);
export type TeamMemberAction = z.infer<typeof TeamMemberActionSchema>;

export const TeamMemberChangeSchema = z
  .object({
    id: z.string().min(1),
    actor: TeamActorRefSchema,
    action: TeamMemberActionSchema,
    /**
     * Cómo se llama lo que tocó, YA legible: «Series 6×800 Z4 · mar 12 ago». El id suelto
     * no sirve en una lista que se lee de un vistazo, y resolverlo en el cliente obligaría
     * a pedir la sesión, el plan o la métrica una por una.
     */
    resourceLabel: z.string().min(1),
    /** Adónde lleva la fila. `null` cuando el recurso ya no existe (una sesión borrada). */
    resourceHref: z.string().min(1).nullable(),
    /**
     * SOBRE QUÉ pasó. `kind: 'season'` con su id y su nombre = pasó en esa temporada;
     * `kind: 'team'` = no cuelga de ninguna (una lectura de la ficha de una persona).
     * Sin este campo la fila sería un hecho sin ámbito, y arriba pone el nombre de UNA
     * temporada: el lector completaría el hueco con la temporada equivocada.
     */
    scope: TeamScopeSchema,
    atUtc: z.string().datetime({ offset: true }),
  })
  .strict();
export type TeamMemberChange = z.infer<typeof TeamMemberChangeSchema>;

export const TeamMemberActivityResponseSchema = z
  .object({
    /** A quién contesta. Viaja de vuelta para que la respuesta no dependa del orden. */
    memberId: z.string().min(1),
    entries: z.array(TeamMemberChangeSchema),
    /**
     * `true` cuando hay más de lo que cabe en la página. Alguien con dos temporadas de
     * historia tiene cientos de entradas y no se traen todas para enseñar las diez
     * últimas.
     */
    hasMore: z.boolean().default(false),
  })
  .strict();
export type TeamMemberActivityResponse = z.infer<typeof TeamMemberActivityResponseSchema>;

/**
 * GET planning/my-team/members/{memberId}/activity?season={slug}&limit={n}
 *   → qué ha hecho esa persona en el equipo.
 *
 * `season` acota igual que en `getMyTeam`: es la temporada que se está mirando. Sin él la
 * respuesta no puede sellar nada como «de esta temporada» y sólo devuelve lo que no
 * cuelga de ninguna. El límite por defecto es corto a propósito: esto se despliega para
 * contestar «¿qué ha tocado últimamente?», no para auditar.
 */
export async function getTeamMemberActivity(
  memberId: string,
  options: { seasonSlug?: string; limit?: number } = {},
): Promise<TeamMemberActivityResponse> {
  const search = new URLSearchParams();
  if (options.seasonSlug) search.set('season', options.seasonSlug);
  if (options.limit) search.set('limit', String(options.limit));
  const query = search.toString();
  const response = await apiClient
    .get(`planning/my-team/members/${memberId}/activity${query ? `?${query}` : ''}`)
    .json();
  return TeamMemberActivityResponseSchema.parse(response);
}
