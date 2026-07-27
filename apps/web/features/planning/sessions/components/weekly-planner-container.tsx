'use client';

// weekly-planner-container.tsx — wiring del planificador semanal.
//
// Temporadas vía GET season/list (useSeasonListQuery — backend real con el módulo
// `planning` activo). Las sesiones llegan por props desde la página (useSessionsQuery,
// contrato training-sessions — MSW hasta que el backend implemente TV-707). Aquí se
// derivan los VM del view; el view queda puro.

import { useSeasonListQuery } from '@/features/planning/seasons/api/queries';
import {
  buildSeasonSlug,
  resolveSeasonIdFromSlug,
} from '@/features/planning/seasons/lib/season-slug';
import { useMemo } from 'react';
import type { TrainingSessionSummary } from '../api/contracts/sessions.contract';
import { WeeklyPlannerView } from './weekly-planner-view';
import type {
  WeeklyPlannerLoadVM,
  WeeklyPlannerNextSessionVM,
  WeeklyPlannerSessionItemVM,
} from './weekly-planner-view-props';

interface WeeklyPlannerContainerProps {
  sessions: TrainingSessionSummary[];
  seasonSlug: string;
  /** Sesión abierta hoy en el editor. */
  selectedSessionId?: string | null;
  /** Abre otra sesión del listado en el editor. */
  onSelectSession?: (id: string) => void;
  /** Alta de sesión: la ejecuta la página (resuelve la temporada y navega). */
  onCreateSession?: () => void;
  creating?: boolean;
}

/** Estados canónicos del glosario → etiqueta de UI. `planned` no existe. */
const STATUS_LABELS: Record<TrainingSessionSummary['status'], string> = {
  draft: 'Borrador',
  assigned: 'Asignada',
  confirmed: 'Confirmada',
  completed: 'Completada',
  skipped: 'Saltada',
};

const nextSessionDateFmt = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
});

function isoToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function sessionDetail(s: TrainingSessionSummary): string {
  const parts: string[] = [];
  if (s.durationMin) parts.push(`${s.durationMin} min`);
  if (s.distanceM) parts.push(`${(s.distanceM / 1000).toFixed(1)} km`);
  parts.push(`${s.blockCount} bloques`);
  return parts.join(' · ');
}

export function WeeklyPlannerContainer({
  sessions,
  seasonSlug,
  selectedSessionId,
  onSelectSession,
  onCreateSession,
  creating,
}: WeeklyPlannerContainerProps) {
  const seasonList = useSeasonListQuery();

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

  const { nextSession, load, items, todayIndex } = useMemo(() => {
    const todayISO = isoToday();
    const ordered = sessions
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    const upcoming = ordered.find(
      (s) => s.date >= todayISO && s.status !== 'completed' && s.status !== 'skipped',
    );
    const next: WeeklyPlannerNextSessionVM | null = upcoming
      ? {
          title: upcoming.title ?? 'Próxima sesión',
          meta: [
            nextSessionDateFmt.format(new Date(`${upcoming.date}T00:00:00`)),
            upcoming.time,
            upcoming.durationMin ? `${upcoming.durationMin} min` : null,
          ]
            .filter(Boolean)
            .join(' • '),
        }
      : null;

    const total = ordered.length;
    const completed = ordered.filter((s) => s.status === 'completed').length;
    const totalMin = ordered.reduce((acc, s) => acc + (s.durationMin ?? 0), 0);
    const loadVM: WeeklyPlannerLoadVM | null =
      total > 0
        ? {
            label: 'Progreso de sesiones',
            done: `${completed} / ${total} sesiones`,
            hint: `${Math.round(totalMin / 60)} h planificadas en total`,
            percent: Math.round((completed / total) * 100),
          }
        : null;

    const list: WeeklyPlannerSessionItemVM[] = ordered.map((s, i) => ({
      id: s.id,
      title: s.title ?? `Sesión ${i + 1}`,
      time: s.time,
      detail: sessionDetail(s),
      statusLabel: STATUS_LABELS[s.status],
    }));

    return {
      nextSession: next,
      load: loadVM,
      items: list,
      todayIndex: (new Date().getDay() + 6) % 7,
    };
  }, [sessions]);

  return (
    <WeeklyPlannerView
      currentSeasonName={currentSeasonName}
      seasons={seasons}
      nextSession={nextSession}
      load={load}
      sessions={items}
      todayIndex={todayIndex}
      selectedSessionId={selectedSessionId}
      onSelectSession={onSelectSession}
      onCreateSession={onCreateSession}
      creating={creating}
    />
  );
}
