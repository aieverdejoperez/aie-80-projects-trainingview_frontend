'use client';

// programming-container.tsx — wiring estable de la pantalla programming (Figma 16893-16509).
//
// Concentra TODA la lógica de datos del programmingio SIN store local. Hay UN solo endpoint:
//   - GET /activities/calendar → eventos del usuario en un rango UTC (useProgrammingViewQuery)
// El detalle del día y el resumen se DERIVAN de ese array en cliente (`lib/programming-derive`):
// ni el nodo Day ni el nodo Summary ni el multi-programmingio existen en el backend.
// El tab de vista, el filtro de deporte y el día seleccionado son estado LOCAL.

import { NewSessionModal } from '@/components/planning/programming/new-session-modal';
import { SikuChatPanel } from '@/components/sesiones/siku-chat-panel';
import { GroupSubjectNotice } from '@/lib/coaching/group-subject-notice';
import { useSubject } from '@/lib/coaching/use-subject';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useTrack } from '@/shared/analytics';
import { normalizeSportCode, useSportDisciplinesQuery } from '@/shared/sports-catalog';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { getISOWeek } from 'date-fns';
import { useParams, usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { scheduleActivityRequest } from '../../activities/api/contracts/activities.contract';
import { useCreateActivityMutation } from '../../activities/api/queries/use-activities';
import { useLibraryQuery } from '../../library/api/queries/use-library';
import type { ActivePlanResponse } from '../../seasons/api/contracts/plan-versions.contract';
import { useActivePlanQuery } from '../../seasons/api/queries/use-planning';
import { SeasonsContainer } from '../../seasons/components/seasons-container';
import { macroColor } from '../../seasons/lib/planning-colors';
import { resolveSeasonIdFromSlug } from '../../seasons/lib/season-slug';
import { type SeasonRef, useOwnedSeasons, useSeasonsHydrated } from '../../seasons/season-store';
import type { ProgrammingEvent } from '../api/contracts/programming-view.contract';
import { useProgrammingViewQuery } from '../api/queries';
import {
  useActivityVisibilityQuery,
  useSetActivityVisibilityMutation,
} from '../api/queries/activity-visibility.queries';
import {
  buildDayDetail,
  dedupeEvents,
  eventStartInstant,
  formatDuration,
  groupEventsByDay,
  toChipStatus,
} from '../lib/programming-derive';
import {
  type ProgrammingSportPresentation,
  type SportPresentationResolver,
  useSportPresentationResolver,
} from '../lib/sport-presentation';
import { ProgrammingLibraryTab } from './programming-library-tab';
import { ProgrammingMonthView } from './programming-month-view';
import type {
  ProgrammingApiSync,
  ProgrammingDayCell,
  ProgrammingDayChip,
  ProgrammingDayDetailVM,
  ProgrammingMonthGrid,
  ProgrammingViewTab,
} from './programming-view-props';
import { ProgrammingWeekView } from './programming-week-view';
import { SessionDetailModal } from './session-detail-modal';

const MAX_CHIPS_PER_DAY = 6;

// Actualización optimista del drag&drop sobre las cachés de LISTA del programmingio
// (['planning','programming', params]). OJO: las claves hermanas
// ['planning','programming','day',...] y ['planning','programming','summary',...] cachean
// OBJETOS, no arrays; un matcher por prefijo las incluiría y el .map crashearía con el
// detalle de día cacheado. El predicate las excluye y la guarda de Array.isArray protege
// ante futuros cambios de forma de la caché. Exportada para test.
export function applyOptimisticMove(
  queryClient: QueryClient,
  eventId: string,
  targetDateISO: string,
  targetTimeUtc = '09:00:00Z',
): void {
  queryClient.setQueriesData(
    {
      predicate: (query) => {
        const key = query.queryKey;
        return (
          key.length === 3 &&
          key[0] === 'planning' &&
          key[1] === 'programming' &&
          typeof key[2] === 'object' &&
          key[2] !== null
        );
      },
    },
    (old: unknown) => {
      // Guarda defensiva: si la caché no es la lista esperada, no tocarla.
      if (!Array.isArray(old)) return old;
      return (old as ProgrammingEvent[]).map((ev) =>
        ev.eventId === eventId
          ? {
              ...ev,
              startAtUtc: `${targetDateISO}T${targetTimeUtc}`,
              date: targetDateISO,
              scheduled: true,
            }
          : ev,
      );
    },
  );
}

/**
 * Presentación (pictograma + color) de un evento, resuelta contra el CATÁLOGO real:
 * `sportDisciplineId` → modalidad → deporte padre → `colorHex`. El join vive en
 * `lib/sport-presentation.ts`; aquí solo se aplica al evento.
 */
function presentationOf(
  event: ProgrammingEvent,
  resolve: SportPresentationResolver,
): ProgrammingSportPresentation {
  return resolve(event.sportDisciplineId);
}

// Formatos es-ES (UTC: la fecha del día es unidad de programmingio, no instante con zona).
const weekdayLongFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  timeZone: 'UTC',
});
const longDateFmt = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});
// Mes y año se formatean por SEPARADO a propósito. El patrón es-ES de
// `{ month: 'long', year: 'numeric' }` intercala la preposición ("junio de 2026"),
// y el diseño pide "JUNIO 2026". El "de" lo mete el idioma, no el código, así que
// no se puede quitar con un replace sin romper otros locales.
const monthLongFmt = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  timeZone: 'UTC',
});
const rangeFmt = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  timeZone: 'UTC',
});

function isoDate(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/**
 * Construye el chip de la grid a partir del evento real.
 *
 * `secondaryLabel` sale vacío y `block`/`customIconSvg` sin valor: distancia, volumen en
 * unidades, bloque de vida e icono a medida NO existen en el DTO real (eran
 * enriquecimientos frontend-first). El chip degrada con elegancia en vez de inventarlos.
 *
 * `sport`/`sportColor` los pone el catálogo a través de `resolve`.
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

/** El más temprano de dos instantes ISO. Comparación por instante, no por texto. */
function earliest(a: string, b: string): string {
  return Date.parse(a) <= Date.parse(b) ? a : b;
}

/** El más tardío de dos instantes ISO. */
function latest(a: string, b: string): string {
  return Date.parse(a) >= Date.parse(b) ? a : b;
}

/**
 * Ventana que se pide al backend: la UNIÓN de la temporada completa y del rango que
 * la rejilla está pintando ahora mismo.
 *
 * La temporada entera entra porque el resumen agrega toda la temporada, no solo el mes
 * visible (mes y semana son proyecciones de los mismos datos).
 *
 * El rango visible entra porque **todo día que se dibuja tiene que consultarse**. Antes
 * la ventana se recortaba a la temporada y la rejilla seguía anclada al mes del día
 * seleccionado (por defecto, HOY), así que una temporada que empieza más tarde pintaba
 * un mes entero de días clicables que la query nunca pedía. Consecuencias reales en beta
 * (2026-07-31): una sesión creada en uno de esos días respondía 201, se guardaba con su
 * `seasonId` correcto y no aparecía JAMÁS —sin ningún error, porque no lo había: el dato
 * estaba y la pantalla no lo pedía—; y un chip arrastrado a uno de esos días se
 * desvanecía al refrescar, con toda la pinta de haberse borrado.
 *
 * Estirar la ventana no ensucia la vista: la query filtra además por `seasonId`
 * server-side, así que ampliar el rango de fechas no cuela eventos de otras temporadas.
 */
export function programmingRangeForSeason(
  season: SeasonRef | undefined,
  visibleRange: { fromUtc: string; toUtc: string },
): { fromUtc: string; toUtc: string } {
  const isDay = (value: string | null | undefined): value is string =>
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

  // Los dos bordes se resuelven POR SEPARADO: una temporada abierta (`end_date: null`, su
  // estado por defecto desde 2026-07-31) tiene inicio pero no fin, y tratarla como "sin
  // rango" desperdiciaría el inicio que sí conocemos.
  return {
    fromUtc: isDay(season?.start_date)
      ? earliest(`${season.start_date}T00:00:00.000Z`, visibleRange.fromUtc)
      : visibleRange.fromUtc,
    // Sin fin no hay borde derecho que respetar; basta con cubrir lo que se está pintando.
    toUtc: isDay(season?.end_date)
      ? latest(`${season.end_date}T23:59:59.999Z`, visibleRange.toUtc)
      : visibleRange.toUtc,
  };
}

/** Construye la grid de mes (6 semanas L→D) centrada en `anchor`, con eventos por día. */
function buildMonthGrid(
  anchor: Date,
  todayISO: string,
  selectedISO: string,
  eventsByDay: ReadonlyMap<string, ProgrammingEvent[]>,
  resolve: SportPresentationResolver,
  activePlan?: ActivePlanResponse | null,
): ProgrammingMonthGrid {
  const year = anchor.getUTCFullYear();
  const month = anchor.getUTCMonth();

  // Primer día del mes y arranque de la grid en lunes (L=1 … D=0→7).
  const first = new Date(Date.UTC(year, month, 1));
  const firstDow = (first.getUTCDay() + 6) % 7; // 0 = lunes
  const gridStart = new Date(first);
  gridStart.setUTCDate(first.getUTCDate() - firstDow);

  const weekdayLabels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

  const weeks: ProgrammingDayCell[][] = [];
  const cursor = new Date(gridStart);
  for (let w = 0; w < 6; w++) {
    const week: ProgrammingDayCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dateISO = isoDate(cursor);
      // Ya vienen ordenados por hora de inicio desde `groupEventsByDay` (el campo
      // `position` era frontend-first y ya no viaja en el DTO real).
      const dayEvents = eventsByDay.get(dateISO) ?? [];
      const chips = dayEvents.slice(0, MAX_CHIPS_PER_DAY).map((ev) => toChip(ev, resolve));
      week.push({
        dateISO,
        dayNumber: cursor.getUTCDate(),
        inCurrentMonth: cursor.getUTCMonth() === month,
        isToday: dateISO === todayISO,
        isSelected: dateISO === selectedISO,
        chips,
        overflowCount: Math.max(0, dayEvents.length - MAX_CHIPS_PER_DAY),
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    // Calcular el macrociclo y mesociclo de la semana
    let weekMacro: ProgrammingWeekInfo['macro'];
    let weekMeso: ProgrammingWeekInfo['meso'];
    let weekMicroName: string | undefined;

    if (activePlan?.macrocycles) {
      // El jueves (día 3) como representante de la semana
      const thursdayISO = week[3]?.dateISO;
      if (thursdayISO) {
        const macro = activePlan.macrocycles.find(
          (m) => m.start_date <= thursdayISO && m.end_date >= thursdayISO,
        );
        if (macro) {
          const macroIdx = activePlan.macrocycles.indexOf(macro);
          weekMacro = {
            id: macro.id,
            color: macroColor(macroIdx),
            name: macro.name,
            span: 1,
          };

          const meso = macro.mesocycles.find(
            (m) => m.start_date <= thursdayISO && m.end_date >= thursdayISO,
          );
          if (meso) {
            const mesoIdx = macro.mesocycles.indexOf(meso);
            // Reutilizamos macroColor pero con un índice basado en macro+meso, o usamos el índice del meso
            // para darle un color ligeramente diferente, o el mismo del macro con opacidad.
            // Según Figma/diseño, el meso suele heredar el tono. Usaremos macroColor(mesoIdx + macroIdx * 3) para variar
            weekMeso = {
              id: meso.id,
              color: macroColor(macroIdx * 5 + mesoIdx),
              name: meso.name,
              span: 1,
            };

            const micro = meso.microcycles.find(
              (m) => m.start_date <= thursdayISO && m.end_date >= thursdayISO,
            );
            if (micro) {
              weekMicroName = micro.name;
            }
          }
        }
      }
    }

    weeks.push({
      days: week,
      macro: weekMacro,
      meso: weekMeso,
      microName: weekMicroName,
    });
  }

  // Segunda pasada: Calcular spans (row-span) para líneas continuas
  let currentMacroStart = 0;
  let currentMesoStart = 0;

  for (let i = 1; i < weeks.length; i++) {
    const prev = weeks[i - 1];
    const curr = weeks[i];

    // Spans de Macrociclo
    if (curr.macro && prev.macro && curr.macro.id === prev.macro.id) {
      // Continúa el mismo macrociclo
      const targetMacro = weeks[currentMacroStart].macro;
      if (targetMacro) targetMacro.span += 1;
      curr.macro = undefined; // Se oculta en esta fila porque la primera abarca todo
    } else {
      currentMacroStart = i;
    }

    // Spans de Mesociclo
    if (curr.meso && prev.meso && curr.meso.id === prev.meso.id) {
      // Continúa el mismo mesociclo
      const targetMeso = weeks[currentMesoStart].meso;
      if (targetMeso) targetMeso.span += 1;
      curr.meso = undefined;
    } else {
      currentMesoStart = i;
    }
  }

  return { weekdayLabels, weeks };
}

/**
 * Gate de la ruta /season/programming:
 *   - Mientras el store de temporadas no ha hidratado → el board gestiona su propio estado
 *     (skeleton in-place, como hasta ahora).
 *   - Con 0 temporadas → renderiza la pantalla de Temporadas en estado vacío (Figma
 *     17152-26188). Se REUTILIZA tal cual el `SeasonsContainer` (cabecera "Temporadas" +
 *     buscador/filtro + "Nueva temporada" + card de empty), que ya es 1:1 con ese diseño —
 *     DRY: cero componentes nuevos.
 *   - Con ≥1 temporada → el board de mes de siempre.
 *
 * ⚠️ Antes este gate preguntaba a `GET /programmings` (0 programmingios = sin temporada). Ese
 * endpoint no existe: multi-programmingio está descartado. La condición real es la misma —
 * "¿tiene el usuario alguna temporada?" — y se resuelve contra el store de temporadas, sin
 * inventar una llamada de red. Vive en su propio componente para no romper el orden de
 * hooks del board cuando se ramifica.
 */
export function ProgrammingContainer({
  activeView = 'month',
}: { activeView?: 'programming' | 'week' | 'month' }) {
  const seasons = useOwnedSeasons();
  const seasonsHydrated = useSeasonsHydrated();
  const subject = useSubject();

  // El sujeto GRUPO se corta ANTES del board: si dejáramos montar el tablero, cada estado
  // vacío suyo (resumen a cero, rejilla sin chips) pasaría por "este grupo no entrena",
  // cuando lo que ocurre es que la agregación no existe. El gate va aquí, tras los hooks,
  // para no alterar su orden.
  if (subject.kind === 'group') {
    return <GroupSubjectNotice screen="El programmingio" />;
  }

  // Solo decidimos el vacío cuando el store ha hidratado; antes de eso el board mantiene su
  // skeleton en sitio (nunca parpadea el estado vacío sobre datos que sí existen).
  if (seasonsHydrated && seasons.length === 0) {
    return <SeasonsContainer />;
  }

  return <ProgrammingBoard activeView={activeView} />;
}

function ProgrammingBoard({ activeView }: { activeView: 'programming' | 'week' | 'month' }) {
  const router = useLocalizedRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  const activeTab: ProgrammingViewTab = activeView === 'programming' ? 'month' : activeView;
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [openedSessionId, setOpenedSessionId] = useState<string | null>(null);
  const track = useTrack();

  // Día seleccionado: por defecto null (solo se abre el sidebar si se pulsa en un día concreto).
  const todayISO = useMemo(() => isoDate(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string | null>(() => {
    const d = searchParams.get('date');
    return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
  });

  const [anchorDate, setAnchorDate] = useState<Date>(() => {
    const d = searchParams.get('date');
    const base = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00:00Z`) : new Date();
    return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1));
  });

  useEffect(() => {
    const d = searchParams.get('date');
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
      setSelectedDate(d);
      const base = new Date(`${d}T00:00:00Z`);
      setAnchorDate(new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), 1)));
    }
  }, [search]);

  // Temporada de la URL. El slug es híbrido (`slugify(nombre)-sufijo de id`) y NO es el
  // identificador: hay que resolverlo contra la lista del store. La URL es la fuente de
  // verdad — no el store de temporada activa, que el layout sincroniza en un efecto y va
  // un render por detrás al cambiar de temporada con el selector.
  const seasonSlug = useParams<{ seasonSlug?: string }>()?.seasonSlug;
  const ownedSeasons = useOwnedSeasons();
  const seasonId = useMemo(
    () => (seasonSlug ? resolveSeasonIdFromSlug(seasonSlug, ownedSeasons) : null),
    [seasonSlug, ownedSeasons],
  );
  const selectedSeason = useMemo(
    () => ownedSeasons.find((season) => season.id === seasonId),
    [ownedSeasons, seasonId],
  );

  // Fecha seleccionada/efectiva: en vista semanal por defecto es HOY (o inicio de temporada si hoy es anterior)
  const effectiveSelectedDate = useMemo(() => {
    if (selectedDate) return selectedDate;
    if (activeView === 'week') {
      if (selectedSeason?.start_date && todayISO < selectedSeason.start_date) {
        return selectedSeason.start_date;
      }
      return todayISO;
    }
    return null;
  }, [selectedDate, activeView, selectedSeason, todayISO]);

  // Mes ancla de la grid = el mes del día seleccionado/efectivo o la fecha ancla actual.
  const anchor = useMemo(() => {
    if (activeView === 'week' && effectiveSelectedDate) {
      const [y, m] = effectiveSelectedDate.split('-').map(Number);
      return new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, 1));
    }
    return anchorDate;
  }, [effectiveSelectedDate, activeView, anchorDate]);

  // Rango UTC de la grid visible (mes ± semanas de relleno) para el contrato de eventos.
  const visibleRange = useMemo(() => {
    const from = new Date(anchor);
    from.setUTCDate(from.getUTCDate() - 7);
    const to = new Date(anchor);
    to.setUTCMonth(to.getUTCMonth() + 1);
    to.setUTCDate(to.getUTCDate() + 7);
    return { fromUtc: from.toISOString(), toUtc: to.toISOString() };
  }, [anchor]);

  const range = useMemo(
    () => programmingRangeForSeason(selectedSeason, visibleRange),
    [selectedSeason, visibleRange],
  );

  // A QUIÉN se está mirando. Viene de la URL (`?athlete=`), que es donde el carril lo
  // escribe: el board no necesita saber quién lo puso ni mantener estado propio, y un
  // enlace pegado en un chat reproduce la misma pantalla.
  const subject = useSubject();

  const viewQuery = useProgrammingViewQuery(
    useMemo(
      () => ({ ...range, seasonId: seasonId ?? undefined, subject }),
      [range, seasonId, subject],
    ),
    seasonSlug ? Boolean(seasonId) : true,
  );

  const activePlanQuery = useActivePlanQuery(seasonId ?? '', subject);

  // Logging estructurado de errores para diagnóstico
  useEffect(() => {
    if (viewQuery.isError) {
      console.error(
        '[ProgrammingBoard] Error cargando vista de eventos de programmingio:',
        viewQuery.error,
      );
    }
  }, [viewQuery.isError, viewQuery.error]);

  const [hasTimedOut, setHasTimedOut] = useState(false);
  useEffect(() => {
    if (viewQuery.isPending && !viewQuery.data) {
      const timer = setTimeout(() => {
        setHasTimedOut(true);
        console.error('[ProgrammingBoard] Timeout cargando datos de programmingio', {
          activeView,
          viewPending: viewQuery.isPending,
        });
      }, 10000);
      return () => clearTimeout(timer);
    }
    setHasTimedOut(false);
  }, [viewQuery.isPending, viewQuery.data, activeView]);

  // Fallo al sincronizar movimientos de drag&drop (flush del buffer): se refleja en el
  // estado de sync visible para que el usuario sepa que hay cambios sin guardar.
  const [moveSyncFailed, setMoveSyncFailed] = useState(false);

  const apiSync: ProgrammingApiSync =
    hasTimedOut || moveSyncFailed || (viewQuery.isError && !viewQuery.data)
      ? 'error'
      : viewQuery.isPending && !viewQuery.data
        ? 'loading'
        : 'ready';

  // Filtro superior ('Todos' | 'Programadas' | 'Planificadas' | 'Realizadas')
  const [filterType, setFilterType] = useState<string>('Todos');

  // Eventos deduplicados por ID para evitar duplicados si la API los devuelve por error.
  const deduplicatedEvents = useMemo(() => dedupeEvents(viewQuery.data ?? []), [viewQuery.data]);

  // Eventos filtrados según el selector superior
  const filteredEvents = useMemo(() => {
    if (filterType === 'Todos') return deduplicatedEvents;
    return deduplicatedEvents.filter((ev) => {
      const status = toChipStatus(ev);
      if (filterType === 'Programadas')
        return status === 'planned' && ev.sourceModule === 'TrainingSession';
      if (filterType === 'Planificadas')
        return (
          status === 'draft' || (status === 'planned' && ev.sourceModule !== 'TrainingSession')
        );
      if (filterType === 'Realizadas') return status === 'finished';
      return true;
    });
  }, [deduplicatedEvents, filterType]);

  // Agrupación por día EN CLIENTE (el nodo Day no existe en el backend).
  const eventsByDay = useMemo(() => groupEventsByDay(filteredEvents), [filteredEvents]);

  // Color y pictograma de cada evento salen del CATÁLOGO (colorHex del deporte padre de
  // la modalidad), no de una paleta escrita en el frontend. Mientras el catálogo está en
  // vuelo el resolver devuelve color `null` y la rejilla se pinta sin color: repintarla
  // entera un instante después sería un parpadeo de color en toda la pantalla.
  const resolveSportPresentation = useSportPresentationResolver();
  const activityVisibilityQuery = useActivityVisibilityQuery(selectedActivityId ?? '');
  const activityVisibilityMutation = useSetActivityVisibilityMutation({
    activityId: selectedActivityId ?? '',
    onSuccess: (data) => {
      track('planning.calendar.change_activity_visibility', {
        activityId: data.activityId,
        configuredIsPublic: data.configuredIsPublic,
      });
    },
  });
  const createActivityMutation = useCreateActivityMutation();
  const libraryQuery = useLibraryQuery();
  const disciplinesQuery = useSportDisciplinesQuery();

  const monthGrid = useMemo(
    () =>
      buildMonthGrid(
        anchor,
        todayISO,
        effectiveSelectedDate ?? '',
        eventsByDay,
        resolveSportPresentation,
        activePlanQuery.data,
      ),
    [
      anchor,
      todayISO,
      effectiveSelectedDate,
      eventsByDay,
      resolveSportPresentation,
      activePlanQuery.data,
    ],
  );

  const periodLabel = useMemo(() => {
    if (activeView === 'week') {
      const weekRow =
        monthGrid.weeks.find((w) => w.days.some((d) => d.isSelected)) ||
        monthGrid.weeks.find((w) => w.days.some((d) => d.isToday)) ||
        monthGrid.weeks[0];
      const firstDay = weekRow?.days[0];
      if (firstDay) {
        const first = new Date(`${firstDay.dateISO}T00:00:00Z`);
        return `SEMANA ${getISOWeek(first)}`;
      }
    }
    return `${monthLongFmt.format(anchor)} ${anchor.getUTCFullYear()}`.toUpperCase();
  }, [anchor, activeView, monthGrid]);

  // Etiqueta de rango de fechas de la cabecera
  const dateRangeLabel = useMemo(() => {
    if (activeView === 'week') {
      const weekRow =
        monthGrid.weeks.find((w) => w.days.some((d) => d.isSelected)) ||
        monthGrid.weeks.find((w) => w.days.some((d) => d.isToday)) ||
        monthGrid.weeks[0];
      const firstDay = weekRow?.days[0];
      const lastDay = weekRow?.days[weekRow.days.length - 1];
      if (firstDay && lastDay) {
        const first = new Date(`${firstDay.dateISO}T00:00:00Z`);
        const last = new Date(`${lastDay.dateISO}T00:00:00Z`);
        return `${rangeFmt.format(first)} – ${rangeFmt.format(last)} ${last.getUTCFullYear()}`;
      }
    }

    // Para mes y schedule, mostrar el rango del mes actual (ej: 01 al 31)
    const firstDay = new Date(anchor);
    const lastDay = new Date(anchor);
    lastDay.setUTCMonth(lastDay.getUTCMonth() + 1);
    lastDay.setUTCDate(0);
    return `${rangeFmt.format(firstDay)} – ${rangeFmt.format(lastDay)} ${lastDay.getUTCFullYear()}`;
  }, [monthGrid, anchor, activeView]);

  // Detalle del día (sidebar) DERIVADO de los eventos del rango. Solo se carga si selectedDate no es null.
  const dayDetail: ProgrammingDayDetailVM | null = useMemo(() => {
    if (!selectedDate) return null;
    const dayDate = new Date(`${selectedDate}T00:00:00Z`);
    if (Number.isNaN(dayDate.getTime())) return null;
    return buildDayDetail(
      selectedDate,
      eventsByDay,
      {
        weekdayLabel: weekdayLongFmt.format(dayDate).toUpperCase(),
        longDateLabel: longDateFmt.format(dayDate),
      },
      // Mismo catálogo que la rejilla: el sidebar no puede pintar un color distinto del
      // chip para la misma sesión. Sin modalidad resuelta va neutro, nunca un glifo o un
      // color aproximados.
      (event) => {
        const presentation = presentationOf(event, resolveSportPresentation);
        return {
          sport: presentation.sport,
          sportColor: presentation.sportColor,
        };
      },
    );
  }, [selectedDate, eventsByDay, resolveSportPresentation]);

  const apiEventCount = viewQuery.data?.length ?? 0;

  // Filtro de deporte: DESACTIVADO hasta que exista el catálogo de disciplinas.
  const sportFilterLabel = 'Deporte';

  useEffect(() => {
    const newSession = searchParams.get('newSession');
    const prefill = searchParams.get('prefill');
    if (!newSession || !prefill) return;
    // Se limpian SOLO los dos parámetros consumidos. Antes se navegaba a `pathname`
    // pelado, lo que borraba de paso el `?athlete=` y deseleccionaba al atleta que el
    // entrenador acababa de elegir.
    const params = new URLSearchParams(search);
    params.delete('newSession');
    params.delete('prefill');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [search, router, pathname, searchParams]);

  // ── Handlers ──────────────────────────────────────────────────────────────────
  const onPrevPeriod = useCallback(() => {
    if (activeView === 'week') {
      const referenceISO = effectiveSelectedDate || todayISO;
      const baseDate = new Date(`${referenceISO}T00:00:00Z`);
      baseDate.setUTCDate(baseDate.getUTCDate() - 7);
      const nextISO = isoDate(baseDate);
      setSelectedDate(nextISO);
      setAnchorDate(new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), 1)));
      return;
    }
    setAnchorDate((prev) => {
      const d = new Date(prev);
      d.setUTCMonth(d.getUTCMonth() - 1);
      d.setUTCDate(1);
      return d;
    });
  }, [effectiveSelectedDate, todayISO, activeView]);

  const onNextPeriod = useCallback(() => {
    if (activeView === 'week') {
      const referenceISO = effectiveSelectedDate || todayISO;
      const baseDate = new Date(`${referenceISO}T00:00:00Z`);
      baseDate.setUTCDate(baseDate.getUTCDate() + 7);
      const nextISO = isoDate(baseDate);
      setSelectedDate(nextISO);
      setAnchorDate(new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), 1)));
      return;
    }
    setAnchorDate((prev) => {
      const d = new Date(prev);
      d.setUTCMonth(d.getUTCMonth() + 1);
      d.setUTCDate(1);
      return d;
    });
  }, [effectiveSelectedDate, todayISO, activeView]);

  const onSelectDay = useCallback((dateISO: string) => setSelectedDate(dateISO), []);
  const onOpenSession = useCallback((sessionId: string) => {
    setOpenedSessionId(sessionId);
  }, []);
  const onExpandDay = useCallback((dateISO: string) => setSelectedDate(dateISO), []);

  const onFilterChange = useCallback((filter: string) => {
    setFilterType(filter);
  }, []);

  // No-op deliberado: sin catálogo de disciplinas no se puede filtrar por deporte (ver
  // `sportFilterLabel`). Se mantiene el handler para no cambiar el contrato del view.
  const onToggleSportFilter = useCallback(() => {}, []);

  const onSelectActivity = useCallback(
    (activityId: string) => {
      setSelectedActivityId(activityId);
      track('planning.calendar.select_activity', { activityId });
    },
    [track],
  );

  const onChangeActivityVisibility = useCallback(
    (value: boolean | null) => {
      if (selectedActivityId) activityVisibilityMutation.mutate(value);
    },
    [activityVisibilityMutation, selectedActivityId],
  );

  const queryClient = useQueryClient();

  const onCreate = useCallback(
    (dateISO?: string) => {
      // Se PARTE de los parámetros actuales, no de un objeto vacío. Arrancando de cero
      // se perdía el `?athlete=`: pulsar "+" para añadir una actividad deseleccionaba
      // al atleta y la sesión acababa creándose en el programmingio del entrenador.
      const params = new URLSearchParams(search);
      params.set('new', '1');
      if (dateISO) params.set('date', dateISO);
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [router, pathname, search],
  );

  // Buffer local de movimientos pendientes para no saturar la BD con peticiones continuas
  const pendingMovesRef = useRef(
    new Map<string, { targetDateISO: string; targetTimeUtc: string }>(),
  );
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushPendingMoves = useCallback(
    async (init?: { keepalive?: boolean }) => {
      if (pendingMovesRef.current.size === 0) return;
      // Snapshot: el buffer NO se vacía por adelantado; cada movimiento se retira solo
      // tras confirmarse, así un fallo no pierde el cambio (queda para el próximo flush).
      const moves = Array.from(pendingMovesRef.current.entries());

      let hadErrors = false;
      for (const [eventId, moveInfo] of moves) {
        try {
          await scheduleActivityRequest(
            eventId,
            {
              startAtUtc: `${moveInfo.targetDateISO}T${moveInfo.targetTimeUtc}`,
            },
            { keepalive: init?.keepalive },
          );
          // Retirar del buffer solo si no llegó un movimiento más nuevo del mismo evento.
          if (pendingMovesRef.current.get(eventId) === moveInfo) {
            pendingMovesRef.current.delete(eventId);
          }
        } catch (err) {
          // El movimiento sigue encolado (o fue sustituido por uno más nuevo del mismo
          // evento); se reintentará en el próximo flush.
          hadErrors = true;
          console.error('[ProgrammingBoard] Error sincronizando movimiento:', err);
        }
      }
      setMoveSyncFailed(hadErrors);
      queryClient.invalidateQueries({ queryKey: ['planning', 'programming'] });
      queryClient.invalidateQueries({ queryKey: ['planning', 'day'] });
    },
    [queryClient],
  );

  // Sincronizar cambios pendientes al desmontar o cambiar de ruta
  useEffect(() => {
    return () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      void flushPendingMoves();
    };
  }, [flushPendingMoves]);

  // Sincronizar también al cerrar/recargar la pestaña: dentro de la ventana de debounce
  // el cleanup de React no llega a ejecutarse, así que beforeunload dispara el flush con
  // keepalive para que las peticiones ya emitidas sobrevivan al cierre del documento.
  useEffect(() => {
    const onBeforeUnload = () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      void flushPendingMoves({ keepalive: true });
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [flushPendingMoves]);

  const onMoveEvent = useCallback(
    (eventId: string, targetDateISO: string, targetTimeUtc = '09:00:00Z') => {
      // 1. Actualización optimista inmediata en la UI (0ms latencia)
      applyOptimisticMove(queryClient, eventId, targetDateISO, targetTimeUtc);

      // 2. Acumular en memoria local y sincronizar con debounce de 2s para ahorrar BD
      pendingMovesRef.current.set(eventId, { targetDateISO, targetTimeUtc });

      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      flushTimerRef.current = setTimeout(() => {
        void flushPendingMoves();
      }, 2000);
    },
    [queryClient, flushPendingMoves],
  );

  // Redimensionar desde la vista semanal (bordes del chip): un solo POST al soltar,
  // sin buffer (no es de alta frecuencia como el drag). Mismo endpoint que el drag
  // (activities/{id}/schedule); el prefijo ['planning','programming'] invalida lista,
  // día y resumen.
  const onResizeEvent = useCallback(
    async (eventId: string, startAtUtc: string, durationMin: number) => {
      try {
        await scheduleActivityRequest(eventId, { startAtUtc, durationMin });
        queryClient.invalidateQueries({
          queryKey: ['planning', 'programming'],
        });
      } catch (err) {
        console.error('[ProgrammingBoard] Error redimensionando evento:', err);
      }
    },
    [queryClient],
  );

  const onChangeTab = useCallback(
    (tab: ProgrammingViewTab) => {
      const params = new URLSearchParams(search);
      const targetSubPath = tab === 'week' ? 'week/view' : tab === 'schedule' ? 'programming' : tab;
      const basePath = pathname.replace(/\/programming(\/.*)?$/, '');
      const queryStr = params.toString();
      const targetUrl = `${basePath}/programming/${targetSubPath}${queryStr ? `?${queryStr}` : ''}`;
      router.push(targetUrl, { scroll: false });
    },
    [pathname, router, search],
  );

  const onCloseDayDetail = useCallback(() => {
    setSelectedDate(null);
  }, []);

  const effectiveOpenedSessionId = useMemo(() => {
    if (!openedSessionId) return null;
    const matchingEvent = deduplicatedEvents.find(
      (e) => e.sessionId === openedSessionId || e.eventId === openedSessionId,
    );
    return matchingEvent?.sessionId || openedSessionId;
  }, [openedSessionId, deduplicatedEvents]);

  const openedSessionTitle = useMemo(() => {
    if (!effectiveOpenedSessionId) return undefined;
    const matchingEvent = deduplicatedEvents.find((e) => e.sessionId === effectiveOpenedSessionId);
    return matchingEvent?.title ?? undefined;
  }, [effectiveOpenedSessionId, deduplicatedEvents]);
  const activeCalendarSports = useMemo(() => {
    const sports = new Set<string>();
    for (const ev of filteredEvents) {
      if (ev.sportDisciplineId) {
        const presentation = presentationOf(ev, resolveSportPresentation);
        if (presentation.sport) {
          sports.add(normalizeSportCode(presentation.sport));
        }
      }
    }
    return Array.from(sports);
  }, [filteredEvents, resolveSportPresentation]);

  const viewProps = {
    dateRangeLabel,
    activeTab,
    sportFilterLabel,
    monthGrid,
    dayDetail,
    apiSync,
    // El detalle del día se deriva de los mismos eventos: no tiene carga propia.
    dayLoading: apiSync === 'loading',
    apiEventCount,
    periodLabel,
    onPrevPeriod,
    onNextPeriod,
    onChangeTab,
    onFilterChange,
    onToggleSportFilter,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
    onCreateFromTemplate: (templateId: string, dateISO: string) => {
      const libraryItems = libraryQuery.data?.items ?? [];
      const item = libraryItems.find((i) => i.id === templateId);
      if (!item) return;

      const disciplines = disciplinesQuery.data ?? [];
      const match = disciplines.find((d) => d.sportId === item.sport) || disciplines[0];
      if (!match) return;

      createActivityMutation.mutate({
        startAtUtc: `${dateISO}T09:00:00Z`,
        seasonId: seasonId ?? undefined,
        sessionPlan: {
          sportDisciplineId: match.id,
          name: item.name,
          type: 'aerobic',
          durationMinutes: item.durationMin && item.durationMin > 0 ? item.durationMin : 60,
          intensity: 'moderate',
          description: item.description ?? '',
        },
      });
    },
    onMoveEvent,
    onResizeEvent,
    selectedActivityId,
    activityVisibility: activityVisibilityQuery.data,
    activityVisibilityLoading: activityVisibilityQuery.isPending,
    activityVisibilityChanging: activityVisibilityMutation.isPending,
    activityVisibilityError: activityVisibilityQuery.isError || activityVisibilityMutation.isError,
    onSelectActivity,
    onChangeActivityVisibility,
    onCloseDayDetail,
    openedSessionId: effectiveOpenedSessionId,
    onCloseSession: () => setOpenedSessionId(null),
    sikuSlot: (
      <SikuChatPanel
        variant="embedded"
        contextSessionId={effectiveOpenedSessionId}
        contextSessionTitle={openedSessionTitle}
        onClearContext={() => setOpenedSessionId(null)}
      />
    ),
    librarySlot: (
      <ProgrammingLibraryTab
        activeCalendarSports={activeCalendarSports}
        onCreateSession={(item) => {
          if (!item) return;
          const params = new URLSearchParams(search);
          params.set('new', '1');
          params.set('templateId', item.id);
          router.push(`${pathname}?${params.toString()}`, { scroll: false });
        }}
      />
    ),
  };

  const showNewSessionModal = searchParams.get('new') === '1';
  const newSessionDate = searchParams.get('date') || todayISO;

  const handleCloseNewSession = useCallback(() => {
    const params = new URLSearchParams(search);
    params.delete('new');
    params.delete('date');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [router, pathname, search]);

  const renderedView = (() => {
    if (activeView === 'week') return <ProgrammingWeekView {...viewProps} />;
    return <ProgrammingMonthView {...viewProps} />;
  })();

  return (
    <>
      {renderedView}
      {showNewSessionModal && (
        <NewSessionModal
          open={showNewSessionModal}
          initialDate={newSessionDate}
          onClose={handleCloseNewSession}
        />
      )}
      {openedSessionId && activeView !== 'month' && (
        <SessionDetailModal
          open={!!openedSessionId}
          sessionId={effectiveOpenedSessionId}
          onClose={() => setOpenedSessionId(null)}
        />
      )}
    </>
  );
}

// ── NOTA DE MIGRACIÓN (Figma 16893-16509: grid de mes + detalle del día) ──────────
// La pantalla se alimenta de UN endpoint real, `GET /activities/calendar`, y agrega el resto
// en cliente (`lib/programming-derive`). El multi-programmingio y los nodos Day/Summary se
// retiraron: eran frontend-first contra rutas que el backend no tiene.
//
// PENDIENTE (el backend aún no expone el dato, no se inventa):
//   · Disciplina del evento — viaja como `sportDisciplineId` (uuid). Sin catálogo cableado
//     no hay icono/color de deporte ni filtro por deporte (ver `sportOf`).
//   · Carga (TSS), distancia, calorías, desnivel, zonas de intensidad y estado de forma —
//     no existen en el DTO: el sidebar y el resumen los muestran a cero.
//   · onOpenSession — sin drawer de sesión (su contrato no existe aún).
