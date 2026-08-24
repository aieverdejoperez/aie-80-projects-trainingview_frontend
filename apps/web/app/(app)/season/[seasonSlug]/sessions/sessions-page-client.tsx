'use client';

// PAGE-R012.C001 — planificador semanal + editor de la sesión prescriptiva + Modal de creación.

import { NewSessionModal } from '@/components/planning/programming/new-session-modal';
import { useProgrammingViewQuery } from '@/features/planning/programming/api/queries';
import { toChipStatus } from '@/features/planning/programming/lib/programming-derive';
import {
  resolveSeasonIdFromSlug,
  useSeasonListQuery,
  withSeasonSlug,
} from '@/features/planning/seasons';
import {
  SessionEditorContainer,
  WeeklyPlannerContainer,
  buildNewSessionRequest,
  sessionErrorMessage,
  useCreateSessionMutation,
} from '@/features/planning/sessions';
import type { ResolvedSessionSummary } from '@/features/planning/sessions/api/contracts/sessions.contract';
import { useSubject } from '@/lib/coaching/use-subject';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { useAthleteProfileQuery } from '@/shared/athlete-profile';
import { AutoSkeleton, Text } from '@/shared/ui';
import { useMemo, useState } from 'react';

export function SessionsPageClient({ seasonSlug }: { seasonSlug: string }) {
  const router = useLocalizedRouter();
  const seasonList = useSeasonListQuery();
  const seasonId = useMemo(
    () =>
      resolveSeasonIdFromSlug(seasonSlug, seasonList.data?.seasons ?? []) ??
      seasonList.data?.seasons[0]?.id ??
      '2d580000-0000-4000-8000-000000000001',
    [seasonSlug, seasonList.data],
  );

  const urlSubject = useSubject();

  // Para poder usar el mismo endpoint que el calendario (`GET /activities/calendar`),
  // extraemos el rango de fechas de la temporada.
  const season = useMemo(
    () => seasonList.data?.seasons.find((s) => s.id === seasonId),
    [seasonList.data, seasonId],
  );

  const { fromUtc, toUtc } = useMemo(() => {
    // Si la temporada no tiene fechas, usamos un rango amplio
    const start = season?.start_date ? new Date(season.start_date) : new Date('2020-01-01');
    const end = season?.end_date ? new Date(season.end_date) : new Date('2030-01-01');
    return {
      fromUtc: start.toISOString(),
      toUtc: end.toISOString(),
    };
  }, [season]);

  const {
    data: activities,
    isLoading,
    isError,
  } = useProgrammingViewQuery({ seasonId, subject: urlSubject, fromUtc, toUtc }, Boolean(seasonId));

  // Mapeamos las actividades al formato de sesión (ResolvedSessionSummary) para que el WeeklyPlannerContainer pueda pintarlas.
  const sessions = useMemo<ResolvedSessionSummary[]>(() => {
    if (!activities) return [];
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    return activities.map((a: any) => {
      // Calculamos la hora y fecha local a partir de startAtUtc
      let time = '00:00';
      let date = a.date ?? '';
      if (a.startAtUtc) {
        const d = new Date(a.startAtUtc);
        time = d.toISOString().substring(11, 16);
        if (!date) date = d.toISOString().substring(0, 10);
      }

      return {
        id: a.eventId, // Para poder arrastrar la tarjeta con scheduleActivity
        seasonId: a.seasonId ?? seasonId,
        status:
          (a.status as 'planned' | 'finished' | 'scheduled' | 'assigned' | 'skipped') ?? 'planned',
        isPlayable:
          toChipStatus(a as Parameters<typeof toChipStatus>[0]) === 'planned' &&
          a.sourceModule === 'TrainingSession',
        blockCount: 0,
        durationMin: a.durationMin ?? undefined,
        distanceM: a.sessionPlan?.distanceKm ? a.sessionPlan.distanceKm * 1000 : undefined,
        title: a.title ?? 'Actividad',
        time,
        date,
        sportId: a.sportDisciplineId,
        scope: undefined,
        origin: { kind: 'personal' },
        divergedFromGroup: false,
        overrideOf: null,
        // Guardamos el sessionId original si existe para poder abrir el editor
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        originalSessionId: a.sessionId ?? null,
      };
    });
  }, [activities, seasonId]);

  const athleteProfileQuery = useAthleteProfileQuery();

  const [createError, setCreateError] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const createSession = useCreateSessionMutation({
    onSuccess: (session) => {
      setCreateError(null);
      setModalOpen(false);
      router.push(
        `${withSeasonSlug(ROUTES.app.season.bySeason.sessions.editor(), seasonSlug)}?id=${session.id}`,
      );
    },
    onError: (error) => setCreateError(sessionErrorMessage(error)),
  });

  function onCreateSession() {
    setCreateError(null);
    router.push(withSeasonSlug(ROUTES.app.season.bySeason.sessions.create.assistant(), seasonSlug));
  }

  function handleDirectCreate() {
    setCreateError(null);
    const defaultDisciplineId = athleteProfileQuery.data?.disciplines?.[0]?.disciplineId;
    createSession.mutate(buildNewSessionRequest(seasonId, defaultDisciplineId));
  }

  // Sesión abierta en el editor: la seleccionada en el planificador o, por defecto,
  // la primera del listado ordenado por fecha y hora.
  const editorSessionId = useMemo(() => {
    // Buscar la sesión original a partir de su ID (eventId)
    if (selectedSessionId) {
      const originalId = (
        sessions.find((s) => s.id === selectedSessionId) as unknown as {
          originalSessionId?: string | null;
        }
      )?.originalSessionId;
      return typeof originalId === 'string' ? originalId : undefined;
    }

    const ordered = (sessions ?? [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    return (ordered[0] as unknown as { originalSessionId?: string | null })?.originalSessionId;
  }, [sessions, selectedSessionId]);

  const initialDate = useMemo(() => {
    if (!sessions || sessions.length === 0) {
      if (season?.start_date && new Date().toISOString().substring(0, 10) < season.start_date) {
        return new Date(`${season.start_date}T00:00:00`);
      }
      return new Date();
    }
    const ordered = sessions.slice().sort((a, b) => a.date.localeCompare(b.date));
    if (ordered[0]?.date) {
      return new Date(`${ordered[0].date}T00:00:00`);
    }
    return new Date();
  }, [sessions, season]);

  if (
    (seasonList.isPending && !seasonList.data) ||
    (Boolean(seasonId) && isLoading && !activities)
  ) {
    return <AutoSkeleton variant="card" className="min-h-[60vh]" />;
  }

  return (
    <div className="flex min-h-full w-full flex-col gap-3.5">
      {createError && (
        <Text tone="muted" className="text-sm text-[color:var(--color-danger)]">
          {createError}
        </Text>
      )}
      <div className="h-auto w-full shrink-0">
        <WeeklyPlannerContainer
          sessions={sessions ?? []}
          selectedSessionId={selectedSessionId ?? null}
          onSelectSession={setSelectedSessionId}
          onCreateSession={onCreateSession}
          onSaveLibrarySession={(item, dateISO) => {
            const defaultDisciplineId = athleteProfileQuery.data?.disciplines?.[0]?.disciplineId;
            createSession.mutate({
              seasonId: seasonId,
              sportId: item.sportId ?? defaultDisciplineId ?? 'swimming',
              date: dateISO,
              time: '09:00',
              title: item.title,
            });
          }}
          creating={createSession.isPending}
          initialDate={initialDate}
        />
      </div>
      <div className="flex min-h-[420px] flex-1 flex-col">
        {editorSessionId ? (
          <SessionEditorContainer sessionId={editorSessionId} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface-sunken p-8 text-center text-text-muted">
            <p className="mb-2 font-medium">Actividad de calendario</p>
            <p className="max-w-md text-sm">
              Esta actividad no tiene una sesión prescriptiva asociada. Para añadir bloques y
              planificación detallada, créala como una Sesión de Entrenamiento.
            </p>
          </div>
        )}
      </div>

      <NewSessionModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
