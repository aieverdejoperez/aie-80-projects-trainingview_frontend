// figma-frame: 18308-12948 (node actualizado para Planificador Semanal con Grid + Biblioteca)
// weekly-planner-container.tsx — ViewModel provider para WeeklyPlannerView con creación y recolocación (Move) de sesiones entre días.

'use client';

import {
  buildSeasonSlug,
  resolveSeasonIdFromSlug,
  useSeasonListQuery,
} from '@/features/planning/seasons';
import { useSportsQuery } from '@/shared/sports-catalog';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { NewSessionModal } from '@/components/planning/calendar/new-session-modal';
import {
  type TrainingSessionSummary,
  sessionErrorMessage,
} from '../api/contracts/sessions.contract';
import { useDeleteSessionMutation } from '../api/queries';
import { WeeklyPlannerView } from './weekly-planner-view';
import type {
  WeeklyPlannerDayVM,
  WeeklyPlannerLibraryItemVM,
  WeeklyPlannerLoadVM,
  WeeklyPlannerNextSessionVM,
  WeeklyPlannerSessionItemVM,
} from './weekly-planner-view-props';

import { LIBRARY_ITEMS_BY_SPORT } from '../api/mocks/weekly-planner-fixtures';

interface WeeklyPlannerContainerProps {
  sessions: TrainingSessionSummary[];
  seasonSlug: string;
  selectedSessionId?: string | null;
  onSelectSession?: (id: string) => void;
  onCreateSession?: () => void;
  creating?: boolean;
}

const STATUS_LABELS: Record<TrainingSessionSummary['status'], string> = {
  draft: 'Borrador',
  assigned: 'Asignada',
  confirmed: 'Confirmada',
  completed: 'Completada',
  skipped: 'Saltada',
};

function getWeekMonday(): Date {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function isoToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isoToDayIndex(isoDateStr: string): number {
  const d = new Date(`${isoDateStr}T00:00:00`);
  return (d.getDay() + 6) % 7; // 0=Mon…6=Sun
}

function sessionDetail(s: TrainingSessionSummary): string {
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

export function WeeklyPlannerContainer({
  sessions,
  seasonSlug,
  selectedSessionId,
  onSelectSession,
  onCreateSession,
  creating,
}: WeeklyPlannerContainerProps) {
  const seasonList = useSeasonListQuery();
  const sportsQuery = useSportsQuery('selectable');
  const librarySportsList = useMemo(() => {
    return (sportsQuery.data ?? []).map((s) => ({
      id: s.id,
      label: s.name,
      sportId: s.code,
    }));
  }, [sportsQuery.data]);

  const [selectedLibrarySportId, setSelectedLibrarySportId] = useState('');

  useEffect(() => {
    if (!selectedLibrarySportId && librarySportsList.length > 0 && librarySportsList[0]) {
      setSelectedLibrarySportId(librarySportsList[0].id);
    }
  }, [librarySportsList, selectedLibrarySportId]);
  const [createdSessions, setCreatedSessions] = useState<WeeklyPlannerSessionItemVM[]>([]);
  const [sessionDayOverrides, setSessionDayOverrides] = useState<Record<string, number>>({});
  /** Movimientos hechos en la vista de mes: id → fecha ISO destino. */
  const [sessionDateOverrides, setSessionDateOverrides] = useState<Record<string, string>>({});

  const seasons = useMemo(
    () =>
      (seasonList.data?.seasons ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        slug: buildSeasonSlug(s),
      })),
    [seasonList.data],
  );

  const currentSeasonName = useMemo(() => {
    const id = resolveSeasonIdFromSlug(seasonSlug, seasons);
    return seasons.find((s) => s.id === id)?.name ?? seasonSlug;
  }, [seasons, seasonSlug]);

  // Semana visible = lunes de esta semana desplazado por `weekOffset`. Estaba declarado
  // más abajo y NUNCA se aplicaba: las flechas de semana no hacían nada.
  const [weekOffset, setWeekOffset] = useState(0);
  const monday = useMemo(() => {
    const base = getWeekMonday();
    base.setDate(base.getDate() + weekOffset * 7);
    base.setHours(0, 0, 0, 0);
    return base;
  }, [weekOffset]);

  const [smallModalOpen, setSmallModalOpen] = useState(false);
  const [smallModalDate, setSmallModalDate] = useState<string | undefined>();

  const handleCreateSessionInternal = useCallback(
    (item?: WeeklyPlannerLibraryItemVM, targetDayIndex?: number, dateISO?: string) => {
      if (item) {
        const newSess: WeeklyPlannerSessionItemVM = {
          id: `preset-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          title: item.title,
          detail: item.detail,
          sportId: item.sportId ?? 'swimming',
          // Desde el mes llega `dateISO`; desde la semana, el índice de día.
          dayIndex: targetDayIndex ?? (dateISO ? isoToDayIndex(dateISO) : 0),
          date: dateISO,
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
        const dateForDay = new Date(monday);
        dateForDay.setDate(dateForDay.getDate() + targetDayIndex);
        const iso = `${dateForDay.getFullYear()}-${String(dateForDay.getMonth() + 1).padStart(2, '0')}-${String(dateForDay.getDate()).padStart(2, '0')}`;
        setSmallModalDate(iso);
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

  const handleMoveSession = useCallback((sessionId: string, targetDayIndex: number) => {
    setSessionDayOverrides((prev) => ({ ...prev, [sessionId]: targetDayIndex }));
  }, []);

  /**
   * Mover en la vista de MES: la sesión va a una FECHA concreta, no a un día de la semana.
   * Se limpia el override de índice de día para que no gane al de fecha — si no, la sesión
   * se quedaría anclada a su antiguo día dentro de la semana visible.
   */
  const handleMoveSessionToDate = useCallback((sessionId: string, dateISO: string) => {
    setSessionDateOverrides((prev) => ({ ...prev, [sessionId]: dateISO }));
    setSessionDayOverrides((prev) => {
      if (!(sessionId in prev)) return prev;
      const next = { ...prev };
      delete next[sessionId];
      return next;
    });
  }, []);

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
      const isPersisted = (sessions ?? []).some((s) => s.id === sessionId);
      if (!isPersisted) return;
      // `onError` por llamada (no del hook) para tener a mano el id que hay que devolver.
      deleteSession.mutate(sessionId, {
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
      const formatIsoDate = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const weekEnd = new Date(monday);
      weekEnd.setDate(weekEnd.getDate() + 6);
      const weekStartISO = formatIsoDate(monday);
      const weekEndISO = formatIsoDate(weekEnd);
      // Fecha efectiva: la del backend salvo que se haya movido en la vista de mes.
      const effectiveDate = (s: TrainingSessionSummary) => sessionDateOverrides[s.id] ?? s.date;
      const weekSessions = ordered.filter((s) => {
        const d = effectiveDate(s);
        return d >= weekStartISO && d <= weekEndISO;
      });

      // Rango del MES al que pertenece la semana visible. La vista de mes necesita las
      // sesiones del mes entero: antes recibía solo las de la semana y las repartía por día
      // de la semana, que es lo que hacía aparecer una sesión en las cinco celdas de su
      // columna.
      const monthStart = new Date(monday.getFullYear(), monday.getMonth(), 1);
      const monthEnd = new Date(monday.getFullYear(), monday.getMonth() + 1, 0);
      const monthStartISO = formatIsoDate(monthStart);
      const monthEndISO = formatIsoDate(monthEnd);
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
          s.status !== 'completed' &&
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
      const completedSessions = weekSessions.filter((s) => s.status === 'completed');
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
      const toItem = (s: TrainingSessionSummary): WeeklyPlannerSessionItemVM => ({
        id: s.id,
        title: s.title ?? 'Sesión',
        time: s.time,
        detail: sessionDetail(s),
        statusLabel: STATUS_LABELS[s.status],
        date: effectiveDate(s),
        dayIndex: sessionDayOverrides[s.id] ?? isoToDayIndex(effectiveDate(s)),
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
      const created = createdSessions.map((s) => {
        const dayIndex = sessionDayOverrides[s.id] ?? s.dayIndex;
        // Las creadas en local también necesitan fecha real: sin ella no se pueden colocar
        // en la celda que les toca del mes.
        const d = new Date(monday);
        d.setDate(d.getDate() + dayIndex);
        // Prioridad: lo movido a mano > la fecha con la que se creó > la de su día en la semana.
        return { ...s, dayIndex, date: sessionDateOverrides[s.id] ?? s.date ?? formatIsoDate(d) };
      });
      const notDiscarded = (s: WeeklyPlannerSessionItemVM) => !discardedIds.includes(s.id);
      // Las tiradas a la papelera desaparecen en el acto; si el DELETE falla,
      // `handleDiscardSession` las saca de `discardedIds` y vuelven a aparecer.
      const list: WeeklyPlannerSessionItemVM[] = [...apiMapped, ...created].filter(notDiscarded);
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
    }, [
      sessions,
      monday,
      createdSessions,
      sessionDayOverrides,
      sessionDateOverrides,
      discardedIds,
    ]);

  const libraryItems = useMemo(
    () =>
      LIBRARY_ITEMS_BY_SPORT[
        librarySportsList.find((s) => s.id === selectedLibrarySportId)?.sportId ?? 'swimming'
      ] ?? [],
    [selectedLibrarySportId, librarySportsList],
  );

  const handlePrevPeriod = useCallback(() => setWeekOffset((prev) => prev - 1), []);
  const handleNextPeriod = useCallback(() => setWeekOffset((prev) => prev + 1), []);

  return (
    <>
      <WeeklyPlannerView
        currentSeasonName={currentSeasonName}
        seasons={seasons}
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
        librarySportsList={librarySportsList}
        onPrevPeriod={handlePrevPeriod}
        onNextPeriod={handleNextPeriod}
        onDiscardSession={handleDiscardSession}
      />
      {discardError && (
        <p role="alert" className="px-2 text-xs font-semibold text-[color:var(--color-danger)]">
          No se pudo tirar la sesión: {discardError}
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
