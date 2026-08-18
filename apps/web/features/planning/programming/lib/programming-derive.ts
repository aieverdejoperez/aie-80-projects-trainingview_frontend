// programming-derive.ts — agregación EN CLIENTE del programmingio.
//
// El backend expone UN endpoint de programmingio, `GET /api/v1/activities/calendar`, que
// devuelve un array plano de eventos. No hay nodo Day ni nodo Summary, y no los habrá: por
// decisión de dominio el día es una AGRUPACIÓN de eventos, no una entidad. Todo lo que la
// pantalla necesita por día / por semana / por temporada se calcula aquí a partir de ese
// array, sin más viajes a red.
//
// Regla de honestidad: lo que el DTO real no trae NO se inventa. Carga (TSS), distancia,
// calorías, desnivel, zonas de intensidad y estado de forma no existen todavía en el
// backend, así que salen a cero / vacío en vez de con datos ficticios. Cuando el backend
// exponga esos agregados, se rellenan aquí y la UI no cambia.

import { NEUTRAL_SPORT_COLOR } from '@/shared/sports-catalog';
import type { ProgrammingEvent } from '../api/contracts/programming-view.contract';
import type {
  ProgrammingDayChip,
  ProgrammingDayDetailVM,
  ProgrammingDaySessionVM,
  ProgrammingLoadLevel,
} from '../components/programming-view-props';
import type { ProgrammingSportPresentation, SportPresentationResolver } from './sport-presentation';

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
 * Prioriza `date` (el día es una unidad de programmingio, no un instante) y cae a `startAtUtc`
 * cuando `date` no viene. Un evento sin ninguno de los dos (plan sin programar y sin fecha)
 * no se puede pintar en la rejilla y se descarta explícitamente.
 */
export function eventDateISO(event: ProgrammingEvent): string | null {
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
export function eventStartInstant(event: ProgrammingEvent): string | null {
  if (event.startAtUtc) return event.startAtUtc;
  const day = eventDateISO(event);
  return day ? `${day}T00:00:00Z` : null;
}

/** El más temprano de dos instantes ISO. Comparación por instante, no por texto. */
function earliest(a: string, b: string): string {
  return Date.parse(a) <= Date.parse(b) ? a : b;
}

/** El más tardío de dos instantes ISO. */
function latest(a: string, b: string): string {
  return Date.parse(a) >= Date.parse(b) ? a : b;
}

// ── Agrupaciones ──────────────────────────────────────────────────────────────

/** Eventos deduplicados por `eventId`, conservando el orden de llegada. */
export function dedupeEvents(events: readonly ProgrammingEvent[]): ProgrammingEvent[] {
  const seen = new Set<string>();
  const list: ProgrammingEvent[] = [];
  for (const event of events) {
    if (seen.has(event.eventId)) continue;
    seen.add(event.eventId);
    list.push(event);
  }
  return list;
}

/**
 * Agrupa por día (ISO `YYYY-MM-DD`). Sustituye a `GET /programmings/{id}/days/{date}`: el nodo
 * Day no existe en el backend. Dentro de cada día los eventos quedan ordenados por hora de
 * inicio — antes se ordenaban por el campo `position`, que era frontend-first y ya no viaja.
 */
export function groupEventsByDay(
  events: readonly ProgrammingEvent[],
): Map<string, ProgrammingEvent[]> {
  const byDay = new Map<string, ProgrammingEvent[]>();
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
 * Agrupa por temporada usando `seasonId`. Sustituye al scope por `programmingId` del contrato
 * viejo: multi-programmingio está descartado y la temporada es el eje real de agrupación. Los
 * eventos sin temporada caen en `NO_SEASON_KEY`.
 */
export function groupEventsBySeason(
  events: readonly ProgrammingEvent[],
): Map<string, ProgrammingEvent[]> {
  const bySeason = new Map<string, ProgrammingEvent[]>();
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
  events: readonly ProgrammingEvent[],
  seasonId: string | null,
): ProgrammingEvent[] {
  return events.filter((event) => (event.seasonId ?? null) === seasonId);
}

// ── Estado visual del evento ──────────────────────────────────────────────────

export type ProgrammingChipStatus = NonNullable<ProgrammingDayChip['status']>;

/**
 * Traduce el `status` (string libre del DTO) + `scheduled` a uno de los 4 estados visuales
 * del chip. Degrada a 'planned' ante un valor desconocido: un estado nuevo del backend no
 * puede tumbar la rejilla.
 */
export function toChipStatus(event: ProgrammingEvent): ProgrammingChipStatus {
  const statusStr = (event.status ?? '').trim().toLowerCase();

  if (
    ['finished', 'completed', 'completada', 'realizada', 'done', 'ejecutada', 'terminada'].includes(
      statusStr,
    )
  ) {
    return 'finished';
  }
  if (['skipped', 'omitida', 'cancelled', 'canceled'].includes(statusStr)) {
    return 'skipped';
  }
  if (['planned', 'draft', 'borrador', 'planificada'].includes(statusStr)) {
    return 'planned';
  }
  if (['scheduled', 'assigned', 'programada'].includes(statusStr)) {
    return 'scheduled';
  }
  return event.scheduled ? 'scheduled' : 'planned';
}

/**
 * Presentación (pictograma + color) de un evento, resuelta contra el CATÁLOGO real:
 * `sportDisciplineId` → modalidad → deporte padre → `colorHex`. El join vive en
 * `lib/sport-presentation.ts`; aquí solo se aplica al evento.
 */
export function presentationOf(
  event: ProgrammingEvent,
  resolve: SportPresentationResolver,
): ProgrammingSportPresentation {
  // Si el título indica explícitamente el deporte (p.ej. "Carrera · Series", "Natación · Umbral", "Ciclismo · Intervalos")
  const title = event.title ?? event.sessionPlan?.name;
  if (title) {
    const prefix = title.split(/[·\-:]/)[0]?.trim();
    if (prefix) {
      const byTitle = resolve(prefix);
      if (
        byTitle.sport !== null &&
        byTitle.sportColor !== null &&
        byTitle.sportColor !== NEUTRAL_SPORT_COLOR
      ) {
        return byTitle;
      }
    }
  }

  const byDiscipline = resolve(event.sportDisciplineId);
  if (byDiscipline.sport || byDiscipline.sportColor) {
    return byDiscipline;
  }
  if (event.sessionPlan?.sportDisciplineId) {
    const byPlan = resolve(event.sessionPlan.sportDisciplineId);
    if (byPlan.sport || byPlan.sportColor) {
      return byPlan;
    }
  }
  return byDiscipline;
}

/**
 * Construye el chip de la grid a partir del evento real.
 */
export function toChip(
  ev: ProgrammingEvent,
  resolve: SportPresentationResolver,
): ProgrammingDayChip {
  const presentation = presentationOf(ev, resolve);
  return {
    eventId: ev.eventId,
    sessionId: ev.sessionId ?? ev.eventId,
    activityId: ev.eventId,
    sourceModule: ev.sourceModule,
    eventType: ev.eventType,
    sport: presentation.sport,
    sportColor: presentation.sportColor,
    primaryLabel: formatDuration(ev.durationMin),
    secondaryLabel: '',
    title: ev.title ?? undefined,
    startAtUtc: eventStartInstant(ev) ?? '',
    durationMin: ev.durationMin,
    status: toChipStatus(ev),
  };
}

/**
 * Ventana que se pide al backend: la UNIÓN de la temporada completa y del rango que
 * la rejilla está pintando ahora mismo.
 */
export function programmingRangeForSeason(
  season: { start_date?: string | null; end_date?: string | null } | undefined,
  visibleRange: { fromUtc: string; toUtc: string },
): { fromUtc: string; toUtc: string } {
  const isDay = (value: string | null | undefined): value is string =>
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

  return {
    fromUtc: isDay(season?.start_date)
      ? earliest(`${season.start_date}T00:00:00.000Z`, visibleRange.fromUtc)
      : visibleRange.fromUtc,
    toUtc: isDay(season?.end_date)
      ? latest(`${season.end_date}T23:59:59.999Z`, visibleRange.toUtc)
      : visibleRange.toUtc,
  };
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

function timeLabel(event: ProgrammingEvent): string {
  const instant = eventStartInstant(event);
  if (!instant) return '--:--';
  const parsed = new Date(instant);
  if (Number.isNaN(parsed.getTime())) return '--:--';
  return `${String(parsed.getUTCHours()).padStart(2, '0')}:${String(parsed.getUTCMinutes()).padStart(2, '0')}`;
}

// ── Detalle del día (antes GET /programmings/{id}/days/{date}) ───────────────────

/** Umbrales de carga del día por VOLUMEN, único agregado que el DTO real permite calcular. */
function loadLevelFromVolume(volumeMin: number): ProgrammingLoadLevel {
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
 * `GET /programmings/{id}/days/{date}`, que no existe ni existirá.
 *
 * Lo que sale a cero porque el DTO real NO lo trae (y no se inventa): TSS, distancia,
 * calorías, desnivel, zonas de intensidad y estado de forma.
 */
export function buildDayDetail(
  dateISO: string,
  eventsByDay: ReadonlyMap<string, ProgrammingEvent[]>,
  labels: DayDetailLabels,
  // Devuelve pictograma Y color juntos: son la misma decisión de presentación y
  // separarlos es cómo el sidebar acababa pintando un color distinto al del chip.
  sportOf: (event: ProgrammingEvent) => Pick<ProgrammingDaySessionVM, 'sport' | 'sportColor'>,
): ProgrammingDayDetailVM {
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
        activityId: event.eventId,
        sport: presentation.sport,
        sportColor: presentation.sportColor,
        title: event.title ?? 'Sesión sin título',
        metaLabel: `${event.eventType} · ${event.durationMin} min`,
        timeLabel: timeLabel(event),
        status: toChipStatus(event),
        isPlayable: toChipStatus(event) === 'planned' && event.sourceModule === 'TrainingSession',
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
    form: {
      fitness: 0,
      fatigue: 0,
      freshness: 0,
      statusLabel: 'Sin datos de forma',
    },
    weekTitle: `RESUMEN · SEMANA ${weekNumber}`,
    weekStats: [
      {
        icon: 'programming',
        label: 'DURACIÓN',
        value: formatDurationLong(weekDurationMin),
      },
      { icon: 'line', label: 'SESIONES', value: String(weekSessions) },
    ],
  };
}
