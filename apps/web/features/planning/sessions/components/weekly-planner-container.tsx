// figma-frame: 18308-12948 (node actualizado para Planificador Semanal con Grid + Biblioteca)
// weekly-planner-container.tsx — ViewModel provider para WeeklyPlannerView con creación y recolocación (Move) de sesiones entre días.

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { NewSessionModal } from '@/components/planning/programming/new-session-modal';
import { GroupSubjectNotice } from '@/lib/coaching/group-subject-notice';
import { useSubject } from '@/lib/coaching/use-subject';
import {
  normalizeSportCode,
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { useScheduleActivityMutation } from '../../activities/api/queries';
// Las filas del listado son RESUELTAS: llevan su ámbito y su procedencia
// (`../api/contracts/session-scope.contract.ts`). El planificador todavía no las pinta,
// pero el tipo tiene que ser el real para que quien añada el aviso de "viene del grupo"
// lo encuentre ya en los datos y no tenga que volver a pedirlo.
import {
  type ResolvedSessionSummary,
  sessionErrorMessage,
} from '../api/contracts/sessions.contract';
import { useDeleteSessionMutation } from '../api/queries';
import { WeeklyPlannerView } from './weekly-planner-view';
import type {
  PlannerPeriodUnit,
  WeeklyPlannerDayVM,
  WeeklyPlannerLibraryItemVM,
  WeeklyPlannerLoadVM,
  WeeklyPlannerNextSessionVM,
  WeeklyPlannerSessionItemVM,
} from './weekly-planner-view-props';

// Sólo se importan los fixtures de la BIBLIOTECA de plantillas (catálogo de sesiones tipo,
// que es contenido editorial, no datos del atleta). `DEFAULT_FIGMA_SESSIONS` y
// `DEFAULT_DAY_TSS` ya no se usan: la semana no se rellena con maqueta.
import { LIBRARY_ITEMS_BY_SPORT, LIBRARY_SPORTS } from '../api/mocks/weekly-planner-fixtures';

interface WeeklyPlannerContainerProps {
  sessions: ResolvedSessionSummary[];
  selectedSessionId?: string | null;
  onSelectSession?: (id: string) => void;
  onCreateSession?: () => void;
  creating?: boolean;
  initialDate?: Date;
}

const STATUS_LABELS: Record<ResolvedSessionSummary['status'], string> = {
  draft: 'Borrador',
  planned: 'Planificada',
  assigned: 'Asignada',
  scheduled: 'Programada',
  finished: 'Completada',
  skipped: 'Saltada',
};

function getWeekMonday(date?: Date): Date {
  const d = date ? new Date(date) : new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

/**
 * Fecha → `YYYY-MM-DD` en hora LOCAL. `toISOString()` no vale: pasa por UTC y en España
 * devuelve el día anterior para cualquier hora antes de las 01:00/02:00.
 */
function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  next.setHours(0, 0, 0, 0);
  return next;
}

/**
 * Lunes de referencia al saltar `offset` meses. Se ancla al día 15 del mes destino y de ahí
 * se retrocede a su lunes: así el lunes resultante cae SIEMPRE dentro del mes que se quiere
 * pintar. Con el día 1 no sirve — el lunes de la semana del día 1 suele pertenecer al mes
 * anterior, y la rejilla del mes se dibuja a partir del mes de este lunes.
 */
function mondayOfMonthOffset(anchor: Date, offset: number): Date {
  const mid = new Date(anchor.getFullYear(), anchor.getMonth() + offset, 15);
  return addDays(mid, -((mid.getDay() + 6) % 7));
}

function isoToday(): string {
  return toISODate(new Date());
}

function isoToDayIndex(isoDateStr: string): number {
  const d = new Date(`${isoDateStr}T00:00:00`);
  return (d.getDay() + 6) % 7; // 0=Mon…6=Sun
}

function sessionDetail(s: ResolvedSessionSummary): string {
  const parts: string[] = [];
  if (s.durationMin) parts.push(`${s.durationMin} min`);
  if (s.distanceM) {
    parts.push(
      s.distanceM >= 1000
        ? `${(s.distanceM / 1000).toFixed(1).replace('.0', '')} km`
        : `${s.distanceM} m`,
    );
  }
  return parts.join(' • ') || 'Sin detalle';
}

const nextSessionDateFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
});

/**
 * Puerta del SUJETO (`lib/coaching/subject.ts`).
 *
 * Las sesiones llegan por props ya filtradas por el sujeto (`useSessionsQuery` lo lee de
 * la URL), así que con un GRUPO seleccionado esta rejilla recibe una lista vacía. Y una
 * semana vacía se lee como "este grupo no tiene nada planificado", que es falso: lo que
 * no existe es la agregación. Se dice en vez de dejarlo ambiguo.
 *
 * Dos componentes para poder cortar sin llamar condicionalmente a los hooks del board.
 */
export function WeeklyPlannerContainer(props: WeeklyPlannerContainerProps) {
  const subject = useSubject();
  if (subject.kind === 'group') return <GroupSubjectNotice screen="El planificador semanal" />;
  return <WeeklyPlannerBoard {...props} />;
}

function WeeklyPlannerBoard({
  sessions,
  selectedSessionId,
  onSelectSession,
  onCreateSession,
  creating,
  initialDate,
}: WeeklyPlannerContainerProps) {
  const [selectedLibrarySportId, setSelectedLibrarySportId] = useState('lib-swimming');
  const [createdSessions, setCreatedSessions] = useState<WeeklyPlannerSessionItemVM[]>([]);
  /**
   * Movimientos OPTIMISTAS: id → fecha ISO destino. Es la ÚNICA representación de "esta
   * sesión se ha movido", venga el arrastre de la semana o del mes, y sólo vive hasta que
   * el listado vuelve del backend con la fecha nueva.
   *
   * Antes había además `sessionDayOverrides` (id → día de la semana): mover en la vista de
   * SEMANA sólo escribía en ese mapa, así que la FECHA de la sesión no cambiaba y al pasar
   * a la vista de mes seguía en su casilla de siempre. Dos mapas, dos verdades.
   */
  const [sessionDateOverrides, setSessionDateOverrides] = useState<Record<string, string>>({});
  const [moveError, setMoveError] = useState<string | null>(null);

  // Lunes de la semana visible. Es un ESTADO con la fecha, no un contador de semanas: la
  // vista de mes navega de mes en mes y con un `weekOffset` no se puede saltar de un mes a
  // otro de una pieza (había que pulsar la flecha 4 ó 5 veces para cambiar de mes).
  const [anchorMonday, setAnchorMonday] = useState<Date>(() => getWeekMonday(initialDate));
  const monday = anchorMonday;

  const [smallModalOpen, setSmallModalOpen] = useState(false);
  const [smallModalDate, setSmallModalDate] = useState<string | undefined>();

  const handleCreateSessionInternal = useCallback(
    (item?: WeeklyPlannerLibraryItemVM, targetDayIndex?: number, dateISO?: string) => {
      if (item) {
        // Nace SIEMPRE con fecha real: desde el mes la trae la celda; desde la semana sale
        // del lunes visible + el día donde se soltó. Sin fecha, la sesión no existía para
        // la vista de mes y se quedaba pegada a la semana en la que se creó.
        const dateForNew = dateISO ?? toISODate(addDays(monday, targetDayIndex ?? 0));
        const newSess: WeeklyPlannerSessionItemVM = {
          id: `preset-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          title: item.title,
          detail: item.detail,
          sportId: item.sportId ?? 'swimming',
          date: dateForNew,
          dayIndex: isoToDayIndex(dateForNew),
          time: '09:00',
          statusLabel: 'Confirmada',
          tss: 45,
        };
        setCreatedSessions((prev) => [...prev, newSess]);
        // OJO — `docs/BACKEND_GAPS.md` § G4: la mini ventana crea con `POST /activities`
        // (dominio calendario) mientras el planificador lista `GET /training-sessions`, así
        // que lo creado aquí NO aparece en la semana hasta que se resuelva ese cruce.
      } else if (dateISO) {
        // Alta desde la vista de MES: la fecha viene dada por la celda.
        setSmallModalDate(dateISO);
        setSmallModalOpen(true);
      } else if (targetDayIndex !== undefined) {
        setSmallModalDate(toISODate(addDays(monday, targetDayIndex)));
        setSmallModalOpen(true);
      } else {
        // BOTÓN "NUEVA SESIÓN" (cabecera) → asistente de creación: primero se elige el
        // DEPORTE (Figma 17824-10135) y a partir de ahí SIKU y el editor se adaptan a esa
        // disciplina. No abre la mini ventana: esa es para añadir algo a un día concreto,
        // que es la ruta de la zona "Añadir actividad" de cada columna.
        onCreateSession?.();
      }
    },
    [monday, onCreateSession],
  );

  // ── Mover una sesión ─────────────────────────────────────────────────────────
  // Mover es CAMBIAR LA FECHA, y punto: la semana y el mes son dos formas de enseñar lo
  // mismo, así que los dos arrastres acaban en la misma función. Antes cada vista escribía
  // en su propio mapa (día de la semana vs fecha) y ninguna de las dos llamaba al backend:
  // el movimiento se perdía al cambiar de vista y desde luego al recargar.
  const scheduleActivity = useScheduleActivityMutation();

  const moveSessionToDate = useCallback(
    (sessionId: string, dateISO: string) => {
      setMoveError(null);
      const persisted = (sessions ?? []).find((s) => s.id === sessionId);
      const currentDate = sessionDateOverrides[sessionId] ?? persisted?.date;
      if (currentDate === dateISO) return; // se soltó donde ya estaba
      // Optimista: la tarjeta cambia de sitio en el acto, en la semana Y en el mes.
      setSessionDateOverrides((prev) => ({ ...prev, [sessionId]: dateISO }));
      // Las creadas arrastrando desde la biblioteca todavía no existen en backend
      // (`docs/BACKEND_GAPS.md` § G4): sólo se mueven en memoria.
      if (!persisted) return;
      // `onError` por llamada (no del hook) para tener a mano el id y la fecha que hay que
      // deshacer. Un 409 aquí es de dominio (sesión completada = inmutable): se dice.
      scheduleActivity.mutate(
        {
          activityId: sessionId,
          body: {
            startAtUtc: new Date(`${dateISO}T${persisted?.time || '00:00'}:00Z`).toISOString(),
          },
        },
        {
          onError: (error: unknown) => {
            setSessionDateOverrides((prev) => {
              if (prev[sessionId] !== dateISO) return prev; // ya se ha vuelto a mover
              const next = { ...prev };
              delete next[sessionId];
              return next;
            });
            setMoveError(sessionErrorMessage(error));
          },
        },
      );
    },
    [sessions, sessionDateOverrides, scheduleActivity],
  );

  /** Vista de SEMANA: el día de la rejilla se traduce a la fecha de esa columna. */
  const handleMoveSession = useCallback(
    (sessionId: string, targetDayIndex: number) =>
      moveSessionToDate(sessionId, toISODate(addDays(monday, targetDayIndex))),
    [monday, moveSessionToDate],
  );

  /** Vista de MES: la celda ya es una fecha. */
  const handleMoveSessionToDate = moveSessionToDate;

  // El movimiento optimista se retira en cuanto el listado ya trae la fecha nueva. Si se
  // quedara, taparía para siempre lo que venga del backend (p. ej. una fecha cambiada
  // desde el editor o desde otro dispositivo).
  useEffect(() => {
    setSessionDateOverrides((prev) => {
      const ids = Object.keys(prev);
      if (ids.length === 0) return prev;
      const next = { ...prev };
      let changed = false;
      for (const id of ids) {
        if ((sessions ?? []).some((s) => s.id === id && s.date === prev[id])) {
          delete next[id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [sessions]);

  // ── Tirar una sesión (arrastrada fuera de los días) ──────────────────────────
  // La tarjeta desaparece al instante (optimista) y, si la sesión existe en backend, se
  // manda el DELETE. Si el borrado falla, se devuelve a la semana y se cuenta el motivo:
  // dejarla oculta haría creer al usuario que se borró algo que sigue ahí.
  const [discardedIds, setDiscardedIds] = useState<string[]>([]);
  const [discardError, setDiscardError] = useState<string | null>(null);
  const deleteSession = useDeleteSessionMutation();

  const handleDiscardSession = useCallback(
    (sessionId: string) => {
      setDiscardError(null);
      setDiscardedIds((prev) => (prev.includes(sessionId) ? prev : [...prev, sessionId]));
      // Las creadas en local y las de demo no existen en backend: basta con quitarlas.
      setCreatedSessions((prev) => prev.filter((s) => s.id !== sessionId));
      const persisted = (sessions ?? []).find((s) => s.id === sessionId);
      const isPersisted = Boolean(persisted);
      if (!isPersisted) return;
      // `onError` por llamada (no del hook) para tener a mano el id que hay que devolver.
      const originalSessionId = (persisted as Record<string, unknown>)?.originalSessionId;
      if (typeof originalSessionId !== 'string' || !originalSessionId) {
        setDiscardError('No se pueden borrar actividades de calendario sin sesión.');
        return;
      }
      deleteSession.mutate(originalSessionId, {
        onError: (error: unknown) => {
          setDiscardedIds((prev) => prev.filter((discarded) => discarded !== sessionId));
          setDiscardError(sessionErrorMessage(error));
        },
      });
    },
    [sessions, deleteSession],
  );

  const { nextSession, load, items, monthItems, monthAnchorISO, todayIndex, weekDays } =
    useMemo(() => {
      const todayISO = isoToday();
      const ordered = (sessions ?? [])
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

      // ─── SÓLO las sesiones de ESTA semana ──────────────────────────────────────
      // Este bloque calculaba `weekStart`, `weekEnd` y `weekISO`… y no los usaba: el filtro
      // nunca se aplicaba. Como el día de la rejilla sale de `isoToDayIndex(s.date)` (el día
      // de la semana de la fecha), TODAS las sesiones de la temporada caían en la semana
      // visible: los miércoles de todo el año se sumaban en el miércoles de esta semana. De
      // ahí que las barras salieran llenas en días donde no hay nada.
      const weekStartISO = toISODate(monday);
      const weekEndISO = toISODate(addDays(monday, 6));
      // Fecha efectiva: la del backend salvo que se haya movido en la vista de mes.
      const effectiveDate = (s: ResolvedSessionSummary) => sessionDateOverrides[s.id] ?? s.date;
      const weekSessions = ordered.filter((s) => {
        const d = effectiveDate(s);
        return d >= weekStartISO && d <= weekEndISO;
      });

      // Rango del MES al que pertenece la semana visible. La vista de mes necesita las
      // sesiones del mes entero: antes recibía solo las de la semana y las repartía por día
      // de la semana, que es lo que hacía aparecer una sesión en las cinco celdas de su
      // columna.
      const monthStartISO = toISODate(new Date(monday.getFullYear(), monday.getMonth(), 1));
      const monthEndISO = toISODate(new Date(monday.getFullYear(), monday.getMonth() + 1, 0));
      const monthSessionsRaw = ordered.filter((s) => {
        const d = effectiveDate(s);
        return d >= monthStartISO && d <= monthEndISO;
      });

      // PRÓXIMA SESIÓN — la primera que queda por hacer a partir de HOY, ordenada por fecha y
      // hora (`ordered` ya viene ordenado). Si hoy quedan sesiones pendientes, la próxima es
      // la de hoy; si no, la del siguiente día con sesión. Si no hay ninguna, es `null` y el
      // hero enseña un vacío honesto: antes se inventaba "Natación · mañana · 07:00 · 45 min",
      // que en producción habría enseñado una sesión que no existe.
      const nowHHmm = `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`;
      const upcoming = ordered.find(
        (s) =>
          s.status !== 'finished' &&
          s.status !== 'skipped' &&
          (s.date > todayISO || (s.date === todayISO && s.time >= nowHHmm)),
      );
      const next: WeeklyPlannerNextSessionVM | null = upcoming
        ? {
            title: upcoming.title ?? 'Sesión',
            sportId: upcoming.sportId,
            meta: [
              upcoming.date === todayISO
                ? 'hoy'
                : nextSessionDateFmt.format(new Date(`${upcoming.date}T00:00:00`)),
              upcoming.time,
              upcoming.durationMin ? `${upcoming.durationMin} min` : null,
            ]
              .filter(Boolean)
              .join(' · '),
          }
        : null;

      // CARGA DE LA SEMANA — todo calculado sobre las sesiones reales de la semana visible.
      // Antes era literal: "12h 32m 15s", "420 Uds", 93%, 12/14 y "zona óptima". Eso en
      // producción son datos falsos en pantalla. La unidad es el MINUTO porque es lo único
      // que trae el contrato (`durationMin`): no hay TSS ni "Uds" que mostrar.
      const totalMinutes = weekSessions.reduce((acc, s) => acc + (s.durationMin ?? 0), 0);
      const completedSessions = weekSessions.filter((s) => s.status === 'finished');
      const completedMinutes = completedSessions.reduce((acc, s) => acc + (s.durationMin ?? 0), 0);
      const formatHm = (min: number) => {
        const h = Math.floor(min / 60);
        const m = min % 60;
        return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
      };
      const loadVM: WeeklyPlannerLoadVM = {
        label: 'Planificadas',
        done: formatHm(completedMinutes),
        hint: formatHm(totalMinutes),
        percent:
          weekSessions.length > 0
            ? Math.round((completedSessions.length / weekSessions.length) * 100)
            : 0,
        completedCount: completedSessions.length,
        totalCount: weekSessions.length,
        // Sin `hintSubLabel`: "zona óptima" era un juicio sin ningún dato detrás.
      };

      // Un único mapeo para semana y mes: dos copias de esto se acabarían separando.
      const toItem = (s: ResolvedSessionSummary): WeeklyPlannerSessionItemVM => ({
        id: s.id,
        title: s.title ?? 'Sesión',
        time: s.time,
        detail: sessionDetail(s),
        statusLabel: STATUS_LABELS[s.status as keyof typeof STATUS_LABELS] || '',
        date: effectiveDate(s),
        // El día de la rejilla SIEMPRE se deriva de la fecha efectiva: es lo que mantiene
        // sincronizadas la vista de semana y la de mes.
        dayIndex: isoToDayIndex(effectiveDate(s)),
        sportId: s.sportId,
        // Carga del día = MINUTOS reales de `durationMin`. Antes aquí se inventaba un TSS
        // (`durationMin * 0.8`) que no existe en el contrato y que acababa pintado en las
        // barras y en las pastillas de cada día. Ver `docs/BACKEND_GAPS.md` § G1: cuando el
        // backend exponga carga real, se cambia ESTA línea y la unidad que rotula la UI.
        tss: s.durationMin,
      });
      const apiMapped: WeeklyPlannerSessionItemVM[] = weekSessions.map(toItem);
      const monthMapped: WeeklyPlannerSessionItemVM[] = monthSessionsRaw.map(toItem);

      // Sin fallback de maqueta: la semana enseña lo que hay. Antes, cuando la temporada no
      // tenía sesiones, se pintaban las 7 de demo del Figma — en producción eso es enseñar
      // entrenamientos que el atleta no tiene, y encima al pulsarlos el editor no podía
      // cargar nada porque `GET training-sessions/{id}` no conoce esos ids.
      // Las creadas en local nacen con fecha, así que su día sale de la fecha igual que el
      // de las del backend. Prioridad: lo movido a mano > la fecha con la que se creó.
      const created = createdSessions.map((s) => {
        const date = sessionDateOverrides[s.id] ?? s.date ?? weekStartISO;
        return { ...s, date, dayIndex: isoToDayIndex(date) };
      });
      const notDiscarded = (s: WeeklyPlannerSessionItemVM) => !discardedIds.includes(s.id);
      // Una creada en local sólo sale en la semana visible si su fecha cae dentro. Antes se
      // colaban TODAS en cualquier semana: creabas una el lunes, pasabas a la semana
      // siguiente y allí seguía.
      const inVisibleWeek = (s: WeeklyPlannerSessionItemVM) =>
        Boolean(s.date && s.date >= weekStartISO && s.date <= weekEndISO);
      // Las tiradas a la papelera desaparecen en el acto; si el DELETE falla,
      // `handleDiscardSession` las saca de `discardedIds` y vuelven a aparecer.
      const list: WeeklyPlannerSessionItemVM[] = [
        ...apiMapped,
        ...created.filter(inVisibleWeek),
      ].filter(notDiscarded);
      const monthList: WeeklyPlannerSessionItemVM[] = [
        ...monthMapped,
        // Las creadas en local solo entran en el mes si su fecha cae dentro.
        ...created.filter((s) => s.date && s.date >= monthStartISO && s.date <= monthEndISO),
      ].filter(notDiscarded);

      // Build weekDays array with day numbers and TSS recalculated for new day positions
      const days: WeeklyPlannerDayVM[] = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday);
        d.setDate(d.getDate() + i);

        const daySessions = list.filter((s) => s.dayIndex === i);
        // `?? 0` y no `?? 45`: una sesión sin duración suma 0, no 45 minutos inventados.
        const dayMinutes = daySessions.reduce((acc, s) => acc + (s.tss ?? 0), 0);

        return {
          dayNumber: d.getDate(),
          // Carga real del día en minutos. Sin sesiones no hay dato: `undefined`, y la
          // pastilla del día enseña "—" en vez de un número de relleno.
          tss: dayMinutes > 0 ? dayMinutes : undefined,
        };
      });

      return {
        nextSession: next,
        load: loadVM,
        items: list,
        monthItems: monthList,
        monthAnchorISO: weekStartISO,
        // Sólo hay "hoy" si la semana visible lo contiene: al navegar a otra semana no puede
        // quedarse un día pintado como hoy (lima + número en círculo). -1 no casa con ningún
        // índice, así que ninguna columna se marca.
        todayIndex:
          todayISO >= weekStartISO && todayISO <= weekEndISO ? (new Date().getDay() + 6) % 7 : -1,
        weekDays: days,
      };
    }, [sessions, monday, createdSessions, sessionDateOverrides, discardedIds]);

  const sportsQuery = useSportsQuery();
  const disciplinesQuery = useSportDisciplinesQuery();

  const activeLibrarySportsList = useMemo(() => {
    if (!sessions || sessions.length === 0) {
      return LIBRARY_SPORTS;
    }

    const sports = sportsQuery.data ?? [];
    const disciplines = disciplinesQuery.data ?? [];

    const activeSportCodes = new Set<string>();

    for (const session of sessions) {
      const rawIdOrCode = session.sportId;
      if (!rawIdOrCode) continue;

      const directSport = sports.find((s) => s.code === rawIdOrCode || s.id === rawIdOrCode);
      if (directSport) {
        activeSportCodes.add(directSport.code);
        continue;
      }

      const discipline = disciplines.find((d) => d.id === rawIdOrCode || d.code === rawIdOrCode);
      if (discipline) {
        const parentSport = sports.find((s) => s.id === discipline.sportId);
        if (parentSport) {
          activeSportCodes.add(parentSport.code);
          continue;
        }
      }

      const normalized = normalizeSportCode(rawIdOrCode);
      if (normalized.includes('run') || normalized.includes('carrera'))
        activeSportCodes.add('running');
      else if (normalized.includes('cycl') || normalized.includes('bici'))
        activeSportCodes.add('cycling');
      else if (normalized.includes('swim') || normalized.includes('nata'))
        activeSportCodes.add('swimming');
      else if (
        normalized.includes('strength') ||
        normalized.includes('fuerza') ||
        normalized.includes('gym')
      )
        activeSportCodes.add('strength');
      else if (normalized.includes('trail')) activeSportCodes.add('trail');
      else if (normalized.includes('triat') || normalized.includes('brick'))
        activeSportCodes.add('triathlon');
      else if (normalized.includes('kayak') || normalized.includes('pirag'))
        activeSportCodes.add('kayak');
      else if (normalized) activeSportCodes.add(normalized);
    }

    const filtered = LIBRARY_SPORTS.filter((item) => activeSportCodes.has(item.sportId));

    return filtered.length > 0 ? filtered : LIBRARY_SPORTS;
  }, [sessions, sportsQuery.data, disciplinesQuery.data]);

  useEffect(() => {
    if (activeLibrarySportsList.length > 0) {
      const isCurrentValid = activeLibrarySportsList.some((s) => s.id === selectedLibrarySportId);
      if (!isCurrentValid && activeLibrarySportsList[0]) {
        setSelectedLibrarySportId(activeLibrarySportsList[0].id);
      }
    }
  }, [activeLibrarySportsList, selectedLibrarySportId]);

  const libraryItems = useMemo(
    () =>
      LIBRARY_ITEMS_BY_SPORT[
        activeLibrarySportsList.find((s) => s.id === selectedLibrarySportId)?.sportId ??
          activeLibrarySportsList[0]?.sportId ??
          'swimming'
      ] ?? [],
    [selectedLibrarySportId, activeLibrarySportsList],
  );

  // Las flechas mueven la UNIDAD que se está viendo: una semana en la vista semanal, un mes
  // en la mensual. Antes siempre saltaban 7 días, así que en el mes había que pulsar cuatro
  // o cinco veces para que la rejilla cambiara de mes — y parecía que no hacía nada.
  const shiftPeriod = useCallback(
    (unit: PlannerPeriodUnit, direction: -1 | 1) =>
      setAnchorMonday((prev) =>
        unit === 'month' ? mondayOfMonthOffset(prev, direction) : addDays(prev, direction * 7),
      ),
    [],
  );
  const handlePrevPeriod = useCallback(
    (unit: PlannerPeriodUnit) => shiftPeriod(unit, -1),
    [shiftPeriod],
  );
  const handleNextPeriod = useCallback(
    (unit: PlannerPeriodUnit) => shiftPeriod(unit, 1),
    [shiftPeriod],
  );

  return (
    <>
      <WeeklyPlannerView
        nextSession={nextSession}
        load={load}
        sessions={items}
        weekDays={weekDays}
        todayIndex={todayIndex}
        selectedSessionId={selectedSessionId}
        onSelectSession={onSelectSession}
        onCreateSession={handleCreateSessionInternal}
        monthSessions={monthItems}
        monthAnchorISO={monthAnchorISO}
        onMoveSession={handleMoveSession}
        onMoveSessionToDate={handleMoveSessionToDate}
        creating={creating}
        libraryItems={libraryItems}
        selectedLibrarySportId={selectedLibrarySportId}
        onSelectLibrarySport={setSelectedLibrarySportId}
        librarySportsList={activeLibrarySportsList}
        onPrevPeriod={handlePrevPeriod}
        onNextPeriod={handleNextPeriod}
        onDiscardSession={handleDiscardSession}
      />
      {discardError && (
        <p role="alert" className="px-2 text-xs font-semibold text-[color:var(--color-danger)]">
          No se pudo tirar la sesión: {discardError}
        </p>
      )}
      {/* Si el PATCH de la fecha falla, la sesión ya ha vuelto a su sitio: hay que decir por
          qué, o el usuario ve cómo su arrastre se deshace solo sin explicación. */}
      {moveError && (
        <p role="alert" className="px-2 text-xs font-semibold text-[color:var(--color-danger)]">
          No se pudo mover la sesión: {moveError}
        </p>
      )}
      {smallModalOpen && (
        <NewSessionModal
          open={smallModalOpen}
          initialDate={smallModalDate}
          onClose={() => setSmallModalOpen(false)}
        />
      )}
    </>
  );
}

