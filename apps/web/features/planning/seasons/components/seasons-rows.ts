// seasons-rows.ts — derivacion PURA de `SeasonListItem[]` (el contrato de
// `GET season/list`) a las filas que pinta `SeasonsView`.
//
// Vive fuera del container a proposito: el mapeo es EXACTAMENTE donde se perdia
// la informacion. `status` viaja en el contrato desde siempre y no llegaba a
// ninguna pantalla (ver el comentario largo de `SeasonRef.status` en
// `season-store.ts`), asi que aqui se puede probar sola, sin React ni red.
//
// Nada se inventa: lo que el contrato no trae se deja `undefined` y la view
// pinta su guion. El unico texto compuesto es el rango de fechas.

import type { SeasonListItem } from '../api/contracts/season-list.contract';
import type { SeasonAthleteOption, SeasonRow } from './seasons-view-props';

/**
 * Locale de formato de fecha. Por defecto 'es-ES', igual que el resto del
 * feature (`use-planning-persistence.ts`, `activities-catalog-view.tsx`).
 */
const DEFAULT_DATE_LOCALE = 'es-ES';

/** Marcador de dato ausente (mismo glifo que usa la tabla en MODELO/DURACION). */
const DASH = '—';

/**
 * «1 ene 2026» a partir del ISO del dia. Se construye desde las tres partes de la
 * fecha, NO con `new Date(iso)`: parsear «2026-01-01» como UTC y pintarlo en un
 * huso al oeste devuelve el 31 de diciembre — la temporada empezaria un anyo antes.
 * Mismo criterio que `formatDayLabel` en `use-planning-persistence.ts`.
 */
export function formatSeasonDate(iso: string, locale = DEFAULT_DATE_LOCALE): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return new Date(year, month - 1, day).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Rango de fechas de la columna FECHAS. `end_date === null` significa temporada
 * ABIERTA (sin fin) en el contrato, no «sin datos»: por eso son textos distintos.
 */
export function formatSeasonDateRange(
  start: string | null | undefined,
  end: string | null | undefined,
  locale = DEFAULT_DATE_LOCALE,
): string {
  if (!start && !end) return DASH;
  if (start && !end) return `Desde ${formatSeasonDate(start, locale)}`;
  if (!start && end) return `Hasta ${formatSeasonDate(end, locale)}`;
  return `${formatSeasonDate(start as string, locale)} – ${formatSeasonDate(end as string, locale)}`;
}

/**
 * Objetivo que da nombre a la temporada: la carrera A es el ancla (dispara pico y
 * taper). Si no hay ninguna A, la mas proxima en el calendario.
 */
export function primarySeasonObjective(item: SeasonListItem) {
  const objectives = item.objectives ?? [];
  if (objectives.length === 0) return null;
  const priorityA = objectives.find((o) => o.priority === 'A');
  if (priorityA) return priorityA;
  return [...objectives].sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
}

/** Segunda linea de la columna TEMPORADA: «evento · fecha objetivo». */
export function seasonSubtitle(
  item: SeasonListItem,
  locale = DEFAULT_DATE_LOCALE,
): string | undefined {
  const objective = primarySeasonObjective(item);
  if (!objective) return undefined;
  return `${objective.name} · ${formatSeasonDate(objective.date, locale)}`;
}

/**
 * Atleta o grupo al que esta asignada la temporada. El contrato admite las dos
 * cosas (o ninguna: temporada del propio entrenador), y la columna ATLETA es una.
 */
export function seasonOwnerId(item: SeasonListItem): string {
  return item.athlete_id ?? item.group_id ?? '';
}

export function seasonOwnerName(item: SeasonListItem): string | undefined {
  return item.athlete_name ?? item.group_name ?? undefined;
}

/** Una fila del listado. Lo que el contrato no trae queda `undefined`. */
export function toSeasonRow(item: SeasonListItem, locale = DEFAULT_DATE_LOCALE): SeasonRow {
  return {
    id: item.id,
    name: item.name,
    subtitle: seasonSubtitle(item, locale),
    athleteName: seasonOwnerName(item),
    dateRange: formatSeasonDateRange(item.start_date, item.end_date, locale),
    durationWeeks: item.summary?.duration_weeks,
    model: item.periodization_model,
    status: item.status,
  };
}

export function toSeasonRows(
  items: ReadonlyArray<SeasonListItem>,
  locale = DEFAULT_DATE_LOCALE,
): SeasonRow[] {
  return items.map((item) => toSeasonRow(item, locale));
}

// Diacriticos combinantes (U+0300-U+036F) que deja `normalize('NFD')`. Mismo
// criterio que `slugifyName` en `lib/season-slug.ts`.
// biome-ignore lint/suspicious/noMisleadingCharacterClass: el rango de combinantes es intencional
const COMBINING_MARKS = /[\u0300-\u036f]/g;

/** Sin acentos y en minusculas, para que «triatlon» encuentre «triatlón». */
function normalize(value: string): string {
  return value.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase();
}

/**
 * Opciones del filtro de atletas, deducidas de las propias temporadas: no hay
 * endpoint de roster accesible desde el feature (el guard B1 impide que
 * planning/ importe athletes/), y este desplegable solo tiene sentido con los
 * atletas que ya aparecen en la lista.
 */
export function athleteOptionsFrom(items: ReadonlyArray<SeasonListItem>): SeasonAthleteOption[] {
  const byId = new Map<string, SeasonAthleteOption>();
  for (const item of items) {
    const id = seasonOwnerId(item);
    const label = seasonOwnerName(item);
    if (!id || !label || byId.has(id)) continue;
    byId.set(id, { id, label });
  }
  return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label));
}

/** Busqueda por nombre, atleta/grupo y evento objetivo + filtro por atleta. */
export function filterSeasons(
  items: ReadonlyArray<SeasonListItem>,
  query: string,
  athleteFilter: string,
): SeasonListItem[] {
  const needle = normalize(query.trim());
  return items.filter((item) => {
    if (athleteFilter && seasonOwnerId(item) !== athleteFilter) return false;
    if (!needle) return true;
    const haystack = [
      item.name,
      seasonOwnerName(item) ?? '',
      ...(item.objectives ?? []).map((o) => o.name),
    ]
      .map(normalize)
      .join(' ');
    return haystack.includes(needle);
  });
}

/** Nº de temporadas en curso — el conteo «· N activas» de la cabecera. */
export function countActiveSeasons(items: ReadonlyArray<SeasonListItem>): number {
  return items.filter((item) => item.status === 'activa').length;
}
