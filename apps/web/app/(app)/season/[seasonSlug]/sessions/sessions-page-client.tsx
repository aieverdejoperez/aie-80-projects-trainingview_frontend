'use client';

// PAGE-R012.C001 — planificador semanal + editor de la sesión prescriptiva + Modal de creación.

import { NewSessionModal } from '@/components/planning/calendar/new-session-modal';
import { useCalendarViewQuery } from '@/features/planning/calendar/api/queries';
import { toChipStatus } from '@/features/planning/calendar/lib/calendar-derive';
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
import type {
  ResolvedSessionSummary,
  SessionStatus,
} from '@/features/planning/sessions/api/contracts/sessions.contract';
import { useSubject } from '@/lib/coaching/use-subject';
import { ROUTES } from '@/lib/routes/gen';
import { useAthleteProfileQuery } from '@/shared/athlete-profile';
import { AutoSkeleton, Text } from '@/shared/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

/**
 * `ResolvedSessionSummary` (contrato, `.strict()`) no declara `originalSessionId` — la fila
 * lo lleva de todos modos para poder reabrir el editor sobre la sesión de origen. Antes se
 * leía con `as any`, que apagaba el chequeo de TODA la fila; esto le da su tipo real.
 */
type SessionWithOriginalId = ResolvedSessionSummary & {
  originalSessionId: string | null;
  /** Si true, la cajita enseña el botón de play. Ver `calendar-derive.ts`: `toChipStatus`. */
  isPlayable: boolean;
};

export function SessionsPageClient({ seasonSlug }: { seasonSlug: string }) {
  const router = useRouter();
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
  } = useCalendarViewQuery({ seasonId, subject: urlSubject, fromUtc, toUtc }, Boolean(seasonId));

  // Mapeamos las actividades al formato de sesión (ResolvedSessionSummary) para que el WeeklyPlannerContainer pueda pintarlas.
  const sessions = useMemo<SessionWithOriginalId[]>(() => {
    if (!activities) return [];
    return activities.map((a) => {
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
        // `a.status` es texto libre del DTO (F4, ver calendar-view.contract.ts): se afirma
        // como `SessionStatus`, no `any` — el `any` apagaba TODO chequeo de esta fila, no
        // sólo el de este campo.
        status: (a.status as SessionStatus | undefined) ?? 'planned',
        // `toChipStatus` traduce SIEMPRE a nuestro vocabulario ('planned'/'draft'/…) — ver
        // su comentario en calendar-derive.ts. Aquí se compara contra esa salida, no contra
        // el texto libre del DTO.
        isPlayable: toChipStatus(a) === 'planned' && a.sourceModule === 'TrainingSession',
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
        // Guardamos el sessionId original si existe para poder abrir el editor.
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
      const originalId = sessions.find((s) => s.id === selectedSessionId)?.originalSessionId;
      return typeof originalId === 'string' ? originalId : undefined;
    }

    const ordered = (sessions ?? [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

    return ordered[0]?.originalSessionId;
  }, [sessions, selectedSessionId]);

  if ((seasonList.isPending && !seasonList.data) || (Boolean(seasonId) && isLoading && !sessions)) {
    return <AutoSkeleton variant="calendar" className="min-h-[60vh]" />;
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
          creating={createSession.isPending}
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
