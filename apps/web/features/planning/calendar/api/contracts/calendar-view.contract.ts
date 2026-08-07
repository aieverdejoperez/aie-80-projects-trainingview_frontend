// API contract — GET /api/v1/activities/calendar
//
// Cabeceras de evento del calendario del usuario en un rango UTC. Es el ÚNICO endpoint de
// calendario que existe en el backend (módulo TrainingSession, ActivityEndpoints.cs) y está
// desplegado en beta: sin sesión responde 401 (= existe), no 404.
//
// ── Alineación 1:1 con el DTO real (verificado contra el OpenAPI de beta, 2026-07-25) ──
//   El DTO se llama CalendarEventHeader en el backend y trae 16 campos:
//     eventId, userId, seasonId?, sportDisciplineId, sessionPlanId?, sessionId?,
//     sessionResultId?, sourceModule, eventType, scheduled, startAtUtc?, endAtUtc?, date?,
//     durationMin, title?, status
//   Casing camelCase (los DTO de /activities y /performance van en camelCase; los de
//   /season y /plan van en snake_case — no hay política global, cada DTO lo declara a mano
//   con [JsonPropertyName]).
//
// ── Lo que este contrato YA NO tiene (y por qué) ────────────────────────────
//   · `calendarId` — el concepto MULTI-CALENDARIO está DESCARTADO. No hay entidad Calendar
//     en el dominio ni endpoints /calendars: el scope de la vista es el usuario, y la
//     agrupación por temporada se hace con `seasonId`.
//   · `block`, `load`, `position`, `sport`, `distanceKm`, `volumeUnits`, `subtitle`,
//     `customIconSvg` — eran enriquecimientos FRONTEND-FIRST que el backend nunca
//     implementó. Lo que la UI necesita de ellos se DERIVA en cliente (ver
//     `../../lib/calendar-derive.ts`); lo que no es derivable queda a cero, no inventado.
//   · El nodo Day (`GET /calendars/{id}/days/{date}`) NO existe por decisión de dominio: el
//     día es una agrupación de eventos, no una entidad. Se calcula en cliente.
//
// ── Findings FE↔BE ──────────────────────────────────────────────────────────
//   F1 · Los `uuid?` del DTO son `Guid?` en .NET: se serializan SIEMPRE (null cuando no hay
//        valor), nunca se omiten → `.nullable()`, NO `.optional()`.
//   F2 · `startAtUtc`/`endAtUtc` son nullable: un evento del plan puede estar sin programar
//        (`scheduled: false`) y entonces solo trae `date`. La UI usa `date` como respaldo
//        para colocarlo en la rejilla (ver `eventDateISO`).
//   F3 · Los tres campos temporales se declaran como string SIN formato validado a
//        propósito: no está verificado si el backend serializa `date` como DateOnly
//        (`YYYY-MM-DD`) o como datetime, ni si los instantes llevan `Z` u offset explícito.
//        Un `.datetime()` de más aquí tumbaría la pantalla entera por un matiz de
//        serialización. El nombre y la nulabilidad sí son 1:1; el formato se valida al usar.
//   F4 · `status` es string libre en el DTO (no enum): el mapeo a los 4 estados visuales del
//        chip vive en cliente y degrada a 'planned' ante un valor desconocido.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3): una
// clave de más o un nombre distinto revientan el parse, que es exactamente lo que queremos
// para enterarnos del drift en el primer render y no en producción.
//
// ⚠️ NULLABLE, NO OPTIONAL — no lo aflojes.
//
// Un campo que puede venir vacío se declara `.nullable()`, NUNCA `.nullable().optional()`.
// La diferencia no es cosmética: `.optional()` acepta que el campo NO VENGA, y entonces un
// backend que dejara de mandarlo pasaría la validación en silencio. Este contrato existe
// justo para que eso no ocurra.
//
// El backend los manda SIEMPRE. Verificado el 2026-08-02, por las cuatro vías:
//   1. `AppApi/Program.cs` no fija `DefaultIgnoreCondition`, así que System.Text.Json
//      escribe los nulos (su default es `Never` omitir).
//   2. `ActivityCalendarHeaderDto` y `ActivitySessionPlanSnapshotDto` no llevan ni un
//      `[JsonIgnore]` (otros DTO del repo sí lo usan, p.ej. `SeasonDto.sport_id` — aquí a
//      propósito no).
//   3. 40 eventos reales de beta, incluidos 15 nacidos del planner y 14 sin programar:
//      CERO campos ausentes. Los nulos llegan como `null`.
//   4. El fixture MSW (22 eventos) tampoco omite ninguno.
//
// Ya se aflojó una vez (cambio sin commitear, revertido en esta rama) y dejó dos tests en
// rojo arrastrándose. Si un parse falla, la respuesta correcta es mirar QUÉ manda el
// backend y arreglar el desajuste, no ensanchar el esquema hasta que deje de quejarse.
// Los dos tests de `calendar-view.contract.test.ts` guardan exactamente esta regla.

import { apiClient } from '@/lib/api/client';
import { SELF, type Subject, subjectSearchParams } from '@/lib/coaching/subject';
import { z } from 'zod';

const CalendarSessionPlanZoneSchema = z
  .object({
    zone: z.string(),
    minutes: z.number().int().nullable(),
    distanceKm: z.number().nullable(),
  })
  .strict();

export const CalendarSessionPlanSnapshotSchema = z
  .object({
    sportDisciplineId: z.string().uuid(),
    name: z.string().nullable(),
    type: z.string(),
    durationMinutes: z.number().int().min(0),
    intensity: z.string(),
    description: z.string(),
    category: z.string().nullable(),
    distanceKm: z.number().nullable(),
    zones: z.array(CalendarSessionPlanZoneSchema).nullable(),
  })
  .strict();

export const CalendarEventSchema = z
  .object({
    eventId: z.string().uuid(),
    userId: z.string().uuid(),
    /** Temporada del evento. Clave de la agrupación por temporada (sustituye a calendarId). */
    seasonId: z.string().uuid().nullable(),
    /** Disciplina deportiva del evento. Hoy solo el id: no hay catálogo cableado en el FE. */
    sportDisciplineId: z.string().uuid(),
    /** Sesión PLANIFICADA de la que nace el evento (si viene del plan). */
    sessionPlanId: z.string().uuid().nullable(),
    /** Sesión concreta ya materializada. */
    sessionId: z.string().uuid().nullable(),
    /** Resultado de la sesión (si ya se ejecutó y se registró). */
    sessionResultId: z.string().uuid().nullable(),
    /** Módulo origen del evento (p.ej. "TrainingSession"). */
    sourceModule: z.string(),
    /** Tipo de evento (p.ej. "ActivityScheduled"). */
    eventType: z.string(),
    /** True si el evento tiene hueco en el calendario; false = vive en el plan sin programar. */
    scheduled: z.boolean(),
    /** Instante de inicio en UTC. Null mientras el evento no está programado (F2, F3). */
    startAtUtc: z.string().nullable(),
    /** Instante de fin en UTC. Null mientras el evento no está programado (F2, F3). */
    endAtUtc: z.string().nullable(),
    /** Día del evento (F3: formato no validado a propósito). */
    date: z.string().nullable(),
    /** Duración del evento en minutos. */
    durationMin: z.number().int(),
    /** Título del evento; nullable (serializado siempre, no omitido). */
    title: z.string().nullable(),
    /** Estado del evento, string libre en el DTO (F4). */
    status: z.string(),
    sessionPlan: CalendarSessionPlanSnapshotSchema.nullable().optional(),
  })
  .strict();
export type CalendarEvent = z.infer<typeof CalendarEventSchema>;

/** La respuesta es un array directo de cabeceras de evento. */
export const CalendarViewResponseSchema = z.array(CalendarEventSchema);
export type CalendarViewResponse = z.infer<typeof CalendarViewResponseSchema>;

/**
 * Filtros del endpoint real. `fromUtc`/`toUtc` acotan el rango; el resto afina el conjunto
 * server-side y son OPCIONALES (omitirlos = sin filtrar por ese eje).
 */
export interface CalendarViewRequest {
  /** Inicio del rango, ISO 8601 en UTC. */
  fromUtc: string;
  /** Fin del rango, ISO 8601 en UTC. */
  toUtc: string;
  /** Solo eventos de esta temporada. */
  seasonId?: string;
  /** Solo eventos de esta planificación. */
  planificationId?: string;
  /** True = solo eventos con sesión planificada asociada; false = solo los que no la tienen. */
  hasSessionPlan?: boolean;
  /**
   * DE QUIÉN son los eventos (`lib/coaching/subject.ts`). Omitirlo o pasar `self`
   * pide los del usuario autenticado, que es lo que este endpoint ha hecho siempre:
   * el scope de `GET /activities/calendar` es el usuario y así se queda para el
   * atleta. `athlete`/`group` añaden `athleteId`/`groupId` y el filtro es
   * server-side, como el resto — traerse la temporada entera del entrenador para
   * filtrarla en cliente sería descargar 24 calendarios para pintar uno.
   */
  subject?: Subject;
}

/** Construye los searchParams omitiendo los filtros no informados (nunca manda `undefined`). */
export function toCalendarSearchParams(params: CalendarViewRequest): Record<string, string> {
  const search: Record<string, string> = {
    fromUtc: params.fromUtc,
    toUtc: params.toUtc,
  };
  if (params.seasonId) search.seasonId = params.seasonId;
  if (params.planificationId) search.planificationId = params.planificationId;
  if (params.hasSessionPlan !== undefined) search.hasSessionPlan = String(params.hasSessionPlan);
  // `self` no aporta ninguna clave: la petición queda byte a byte como antes.
  Object.assign(search, subjectSearchParams(params.subject ?? SELF));
  return search;
}

export async function getCalendarView(params: CalendarViewRequest): Promise<CalendarViewResponse> {
  const response = await apiClient
    .get('activities/calendar', { searchParams: toCalendarSearchParams(params) })
    .json();
  return CalendarViewResponseSchema.parse(response);
}
