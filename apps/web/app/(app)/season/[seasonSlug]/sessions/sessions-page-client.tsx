'use client';

// PAGE-R012.C001 — planificador semanal + editor de la sesión prescriptiva.
//
// Capa de página: es la ÚNICA que sabe resolver el slug de temporada de la URL a su
// identificador (regla B1 · la feature de sesiones no importa la de temporadas para
// esto). El slug es híbrido (`slugify(nombre)-sufijo de id`): pasarlo crudo como
// seasonId al listado devuelve cero filas sin error visible, un fallo silencioso.
// También es quien da de alta la sesión (POST training-sessions) y navega al editor
// con el id real que devuelve el 201.

import {
  resolveSeasonIdFromSlug,
  useSeasonListQuery,
  withSeasonSlug,
} from '@/features/planning/seasons';
import {
  SessionEditorContainer,
  SessionsEmptyState,
  WeeklyPlannerContainer,
  buildNewSessionRequest,
  sessionErrorMessage,
  useCreateSessionMutation,
  useSessionsQuery,
} from '@/features/planning/sessions';
import { ROUTES } from '@/lib/routes/gen';
import { Spinner, Text } from '@/shared/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

export function SessionsPageClient({ seasonSlug }: { seasonSlug: string }) {
  const router = useRouter();
  const seasonList = useSeasonListQuery();
  const seasonId = useMemo(
    () => resolveSeasonIdFromSlug(seasonSlug, seasonList.data?.seasons ?? []),
    [seasonSlug, seasonList.data],
  );

  const {
    data: sessions,
    isLoading,
    isError,
  } = useSessionsQuery({ seasonId: seasonId ?? undefined }, { enabled: Boolean(seasonId) });

  const [createError, setCreateError] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  const createSession = useCreateSessionMutation({
    onSuccess: (session) => {
      setCreateError(null);
      // La ruta del editor se construye con el builder + withSeasonSlug (B9); el id
      // viaja como query param, tal y como lo declara lib/routes/config.ts.
      router.push(
        `${withSeasonSlug(ROUTES.app.season.bySeason.sessions.editor(), seasonSlug)}?id=${session.id}`,
      );
    },
    onError: (error) => setCreateError(sessionErrorMessage(error)),
  });

  function onCreateSession() {
    if (!seasonId) return;
    setCreateError(null);
    createSession.mutate(buildNewSessionRequest(seasonId));
  }

  // Sesión abierta en el editor: la seleccionada en el planificador o, por defecto,
  // la primera del listado ordenado por fecha y hora.
  const editorSessionId = useMemo(() => {
    if (selectedSessionId) return selectedSessionId;
    const ordered = (sessions ?? [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    return ordered[0]?.id;
  }, [sessions, selectedSessionId]);

  if (seasonList.isPending || (Boolean(seasonId) && isLoading)) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner size="lg" className="text-primary" />
      </div>
    );
  }

  if (isError || (sessions && sessions.length > 0)) {
    return (
      <div className="flex h-full w-full flex-col gap-2 overflow-hidden">
        {createError && (
          <Text tone="muted" className="text-sm text-[color:var(--color-danger)]">
            {createError}
          </Text>
        )}
        <div className="flex h-full w-full flex-row gap-4 overflow-hidden">
          <div className="flex w-1/2 min-w-[400px] h-full overflow-hidden">
            <WeeklyPlannerContainer
              sessions={sessions ?? []}
              seasonSlug={seasonSlug}
              selectedSessionId={editorSessionId ?? null}
              onSelectSession={setSelectedSessionId}
              onCreateSession={seasonId ? onCreateSession : undefined}
              creating={createSession.isPending}
            />
          </div>
          <div className="flex w-1/2 min-w-[400px] h-full overflow-hidden">
            <SessionEditorContainer sessionId={editorSessionId} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <SessionsEmptyState
      seasonSlug={seasonSlug}
      onCreateSession={seasonId ? onCreateSession : undefined}
      creating={createSession.isPending}
      error={createError}
    />
  );
}
