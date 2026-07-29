// calendar-derive.ts — agregación EN CLIENTE del calendario.
//
// El backend expone UN endpoint de calendario, `GET /api/v1/activities/calendar`, que
// devuelve un array plano de eventos. No hay nodo Day ni nodo Summary, y no los habrá: por
// decisión de dominio el día es una AGRUPACIÓN de eventos, no una entidad. Todo lo que la
// pantalla necesita por día / por semana / por temporada se calcula aquí a partir de ese
// array, sin más viajes a red.
//
// Regla de honestidad: lo que el DTO real no trae NO se inventa. Carga (TSS), distancia,
// calorías, desnivel, zonas de intensidad y estado de forma no existen todavía en el
// backend, así que salen a cero / vacío en vez de con datos ficticios. Cuando el backend
// exponga esos agregados, se rellenan aquí y la UI no cambia.

import type { CalendarEvent } from '../api/contracts/calendar-view.contract';
import type {
  CalendarDayChip,
  CalendarDayDetailVM,
  CalendarDaySessionVM,
  CalendarLoadLevel,
  CalendarSeasonSummaryVM,
} from '../components/calendar-view-props';

/** Clave de agrupación de los eventos sin temporada asignada. */
export const NO_SEASON_KEY = '__sin-temporada__';

// ── Fechas ────────────────────────────────────────────────────────────────────

function isoDateFromUtc(instant: string): string | null {
  const parsed = new Date(instant);
  if (Number.isNaN(parsed.getTime())) return null;
  return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, '0')}-${String(
    parsed.getUTCDate(),
  ).padStart(2, '0')}`;
}

/**
 * Día (ISO `YYYY-MM-DD`) al que pertenece el evento, o null si no se puede situar.
 *
 * Prioriza `date` (el día es una unidad de calendario, no un instante) y cae a `startAtUtc`
 * cuando `date` no viene. Un evento sin ninguno de los dos (plan sin programar y sin fecha)
 * no se puede pintar en la rejilla y se descarta explícitamente.
 */
export function eventDateISO(event: CalendarEvent): string | null {
  if (event.date) {
    const dateOnly = event.date.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) return dateOnly;
  }
  if (event.startAtUtc) return isoDateFromUtc(event.startAtUtc);
  return null;
}

/**
 * Instante de arranque utilizable por la UI (la vista semanal posiciona por hora). Si el
 * evento no está programado, se ancla a las 00:00Z de su día para que siga siendo pintable.
 */
export function eventStartInstant(event: CalendarEvent): string | null {
  if (event.startAtUtc) return event.startAtUtc;
  const day = eventDateISO(event);
  return day ? `${day}T00:00:00Z` : null;
}

// ── Agrupaciones ──────────────────────────────────────────────────────────────

/** Eventos deduplicados por `eventId`, conservando el orden de llegada. */
export function dedupeEvents(events: readonly CalendarEvent[]): CalendarEvent[] {
  const seen = new Set<string>();
  const list: CalendarEvent[] = [];
  for (const event of events) {
    if (seen.has(event.eventId)) continue;
    seen.add(event.eventId);
    list.push(event);
  }
  return list;
}

/**
 * Agrupa por día (ISO `YYYY-MM-DD`). Sustituye a `GET /calendars/{id}/days/{date}`: el nodo
 * Day no existe en el backend. Dentro de cada día los eventos quedan ordenados por hora de
 * inicio — antes se ordenaban por el campo `position`, que era frontend-first y ya no viaja.
 */
export function groupEventsByDay(events: readonly CalendarEvent[]): Map<string, CalendarEvent[]> {
  const byDay = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const day = eventDateISO(event);
    if (!day) continue;
    const list = byDay.get(day);
    if (list) list.push(event);
    else byDay.set(day, [event]);
  }
  for (const list of byDay.values()) {
    list.sort((a, b) => (eventStartInstant(a) ?? '').localeCompare(eventStartInstant(b) ?? ''));
  }
  return byDay;
}

/**
 * Agrupa por temporada usando `seasonId`. Sustituye al scope por `calendarId` del contrato
 * viejo: multi-calendario está descartado y la temporada es el eje real de agrupación. Los
 * eventos sin temporada caen en `NO_SEASON_KEY`.
 */
export function groupEventsBySeason(
  events: readonly CalendarEvent[],
): Map<string, CalendarEvent[]> {
  const bySeason = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const key = event.seasonId ?? NO_SEASON_KEY;
    const list = bySeason.get(key);
    if (list) list.push(event);
    else bySeason.set(key, [event]);
  }
  return bySeason;
}

/** Eventos de una temporada concreta (`null` = los que no tienen temporada). */
export function eventsOfSeason(
  events: readonly CalendarEvent[],
  seasonId: string | null,
): CalendarEvent[] {
  return events.filter((event) => (event.seasonId ?? null) === seasonId);
}

// ── Estado visual del evento ──────────────────────────────────────────────────

export type CalendarChipStatus = NonNullable<CalendarDayChip['status']>;

/**
 * Traduce el `status` (string libre del DTO) + `scheduled` a uno de los 4 estados visuales
 * del chip. Degrada a 'planned' ante un valor desconocido: un estado nuevo del backend no
 * puede tumbar la rejilla.
 */
export function toChipStatus(event: CalendarEvent): CalendarChipStatus {
  const statusStr = (event.status ?? '').trim().toLowerCase();

  if (['completed', 'completada', 'realizada', 'done', 'ejecutada'].includes(statusStr)) {
    return 'completed';
  }
  if (['skipped', 'omitida', 'cancelled', 'canceled'].includes(statusStr)) {
    return 'skipped';
  }
  if (['draft', 'borrador', 'planificada'].includes(statusStr)) {
    return 'draft';
  }
  return event.scheduled ? 'planned' : 'draft';
}

// ── Formato ───────────────────────────────────────────────────────────────────

export function formatDuration(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, '0')}`;
}

export function formatDurationLong(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function timeLabel(event: CalendarEvent): string {
  const instant = eventStartInstant(event);
  if (!instant) return '--:--';
  const parsed = new Date(instant);
  if (Number.isNaN(parsed.getTime())) return '--:--';
  return `${String(parsed.getUTCHours()).padStart(2, '0')}:${String(parsed.getUTCMinutes()).padStart(2, '0')}`;
}

// ── Detalle del día (antes GET /calendars/{id}/days/{date}) ───────────────────

/** Umbrales de carga del día por VOLUMEN, único agregado que el DTO real permite calcular. */
function loadLevelFromVolume(volumeMin: number): CalendarLoadLevel {
  if (volumeMin >= 120) return 'alta';
  if (volumeMin >= 45) return 'media';
  return 'baja';
}

/** Lunes (ISO) de la semana a la que pertenece el día, y su número de semana ISO. */
function isoWeekOf(dateISO: string): { weekNumber: number; days: Set<string> } {
  const date = new Date(`${dateISO}T00:00:00Z`);
  const dow = (date.getUTCDay() + 6) % 7; // 0 = lunes
  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() - dow);

  const days = new Set<string>();
  const cursor = new Date(monday);
  for (let i = 0; i < 7; i++) {
    days.add(
      `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}-${String(
        cursor.getUTCDate(),
      ).padStart(2, '0')}`,
    );
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  // Semana ISO: el jueves de la semana decide el año.
  const thursday = new Date(monday);
  thursday.setUTCDate(monday.getUTCDate() + 3);
  const firstThursday = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 4));
  const firstDow = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDow + 3);
  const weekNumber =
    1 + Math.round((thursday.getTime() - firstThursday.getTime()) / (7 * 24 * 3600 * 1000));

  return { weekNumber, days };
}

export interface DayDetailLabels {
  weekdayLabel: string;
  longDateLabel: string;
}

/**
 * Detalle del día seleccionado, derivado del array de eventos. Sustituye 1:1 al endpoint
 * `GET /calendars/{id}/days/{date}`, que no existe ni existirá.
 *
 * Lo que sale a cero porque el DTO real NO lo trae (y no se inventa): TSS, distancia,
 * calorías, desnivel, zonas de intensidad y estado de forma.
 */
export function buildDayDetail(
  dateISO: string,
  eventsByDay: ReadonlyMap<string, CalendarEvent[]>,
  labels: DayDetailLabels,
  // Devuelve pictograma Y color juntos: son la misma decisión de presentación y
  // separarlos es cómo el sidebar acababa pintando un color distinto al del chip.
  sportOf: (event: CalendarEvent) => Pick<CalendarDaySessionVM, 'sport' | 'sportColor'>,
): CalendarDayDetailVM {
  const dayEvents = eventsByDay.get(dateISO) ?? [];
  const volumeMin = dayEvents.reduce((acc, event) => acc + event.durationMin, 0);
  const loadLevel = loadLevelFromVolume(volumeMin);

  const { weekNumber, days } = isoWeekOf(dateISO);
  let weekDurationMin = 0;
  let weekSessions = 0;
  for (const day of days) {
    const events = eventsByDay.get(day) ?? [];
    weekSessions += events.length;
    for (const event of events) weekDurationMin += event.durationMin;
  }

  return {
    header: {
      dayNumber: Number(dateISO.slice(8, 10)),
      weekdayLabel: labels.weekdayLabel,
      longDateLabel: labels.longDateLabel,
      loadLevel,
    },
    // Se copian `sport` y `sportColor` de una en una, sin `...sportOf(event)`: el
    // resolver del catálogo devuelve además `sportId`/`sportLabel` para los agregados,
    // y el spread los colaría en el VM de la sesión.
    sessions: dayEvents.map((event) => {
      const presentation = sportOf(event);
      return {
        sessionId: event.sessionId ?? event.eventId,
        sport: presentation.sport,
        sportColor: presentation.sportColor,
        title: event.title ?? 'Sesión sin título',
        metaLabel: `${event.eventType} · ${event.durationMin} min`,
        timeLabel: timeLabel(event),
        status: toChipStatus(event),
      };
    }),
    kpis: [
      { value: formatDurationLong(volumeMin), label: 'VOLUMEN' },
      { value: '0', label: 'TSS' },
      {
        value: loadLevel === 'baja' ? 'Baja' : loadLevel === 'media' ? 'Media' : 'Alta',
        label: 'CARGA',
      },
      { value: '0 km', label: 'DISTANCIA' },
      { value: '0', label: 'CALORÍAS' },
      { value: '0 m', label: 'DESNIVEL' },
    ],
    // Zonas de intensidad: el DTO real no las trae. Vacío = la barra no se pinta.
    zones: [],
    zonesTotalLabel: formatDurationLong(0),
    // Estado de forma (CTL/ATL/TSB): tampoco existe en backend todavía.
    form: { fitness: 0, fatigue: 0, freshness: 0, statusLabel: 'Sin datos de forma' },
    weekTitle: `RESUMEN · SEMANA ${weekNumber}`,
    weekStats: [
      { icon: 'calendar', label: 'DURACIÓN', value: formatDurationLong(weekDurationMin) },
      { icon: 'line', label: 'SESIONES', value: String(weekSessions) },
    ],
  };
}

// ── Resumen de temporada (antes GET /calendars/{id}/summary) ──────────────────

/**
 * Resumen agregado de un conjunto de eventos. Con `seasonId` acota a esa temporada
 * (agrupación por `seasonId`); sin él, agrega todo lo cargado en el rango.
 *
 * Distancia y carga media salen a cero porque el DTO real no las trae. El reparto por
 * deporte se calcula desde la disciplina de cada actividad y su deporte padre del catálogo.
 */
export function buildSeasonSummary(
  events: readonly CalendarEvent[],
  seasonId?: string | null,
  presentationOf?: (event: CalendarEvent) => {
    sport: CalendarSeasonSummaryVM['sports'][number]['sport'] | null;
    sportColor: string | null;
    sportId?: string | null;
    sportLabel?: string | null;
  },
): CalendarSeasonSummaryVM {
  const scoped = seasonId === undefined ? [...events] : eventsOfSeason(events, seasonId);
  const totalMinutes = scoped.reduce((acc, event) => acc + event.durationMin, 0);
  const bySport = new Map<
    string,
    {
      sport: CalendarSeasonSummaryVM['sports'][number]['sport'];
      label: string;
      color: string;
      minutes: number;
    }
  >();

  if (presentationOf) {
    for (const event of scoped) {
      const presentation = presentationOf(event);
      if (
        !presentation.sport ||
        !presentation.sportId ||
        !presentation.sportLabel ||
        !presentation.sportColor
      )
        continue;

      const current = bySport.get(presentation.sportId);
      if (current) {
        current.minutes += event.durationMin;
      } else {
        bySport.set(presentation.sportId, {
          sport: presentation.sport,
          label: presentation.sportLabel,
          color: presentation.sportColor,
          minutes: event.durationMin,
        });
      }
    }
  }

  const resolvedMinutes = [...bySport.values()].reduce((sum, item) => sum + item.minutes, 0);
  const sports = [...bySport.values()]
    .sort((left, right) => right.minutes - left.minutes || left.label.localeCompare(right.label))
    .map(({ sport, label, color, minutes }) => ({
      sport,
      label,
      color,
      percent: resolvedMinutes === 0 ? 0 : Math.round((minutes / resolvedMinutes) * 100),
    }));

  return {
    volumeHours: Math.floor(totalMinutes / 60),
    volumeMinutes: totalMinutes % 60,
    totalDistanceKm: 0,
    totalSessions: scoped.length,
    averageLoad: 0,
    sports,
  };
}
