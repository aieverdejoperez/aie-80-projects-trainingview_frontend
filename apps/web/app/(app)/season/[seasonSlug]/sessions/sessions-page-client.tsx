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
import { useAthleteProfileQuery } from '@/shared/athlete-profile';
import { ROUTES } from '@/lib/routes/gen';
import { AutoSkeleton, Text } from '@/shared/ui';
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
  const athleteProfileQuery = useAthleteProfileQuery();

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
    const defaultDisciplineId = athleteProfileQuery.data?.disciplines?.[0]?.disciplineId;
    createSession.mutate(buildNewSessionRequest(seasonId, defaultDisciplineId));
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
    return <AutoSkeleton variant="calendar" className="min-h-[60vh]" />;
  }

  if (isError || (sessions && sessions.length > 0)) {
    return (
      <div className="-mx-4 -my-5 flex min-h-screen flex-col gap-3.5 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6">
        {createError && (
          <Text tone="muted" className="text-sm text-[color:var(--color-danger)]">
            {createError}
          </Text>
        )}
        {/* TOP: Planificador semanal / mensual 100% ancho (1:1 Figma Laurent) */}
        <div className="h-auto w-full shrink-0">
          <WeeklyPlannerContainer
            sessions={sessions ?? []}
            seasonSlug={seasonSlug}
            selectedSessionId={editorSessionId ?? null}
            onSelectSession={setSelectedSessionId}
            onCreateSession={seasonId ? onCreateSession : undefined}
            creating={createSession.isPending}
          />
        </div>

        {/* BOTTOM: Editor de sesión detallado 100% ancho */}
        <div className="flex min-h-[420px] flex-1 flex-col">
          <SessionEditorContainer sessionId={editorSessionId} />
        </div>
      </div>
    );
  }

  return (
    // `min-h-full` sin `overflow-hidden`: con `h-full` + recorte, en cuanto planificador y
    // editor pedían más alto que la ventana el contenido se cortaba y NO había forma de
    // llegar a él (el <main> del shell no scrolleaba porque este div medía justo la ventana).
    // Ahora crece y es el <main> —que ya es `overflow-y-auto`— el que scrollea cuando toca.
    <div className="flex min-h-full w-full flex-col gap-3.5">
      {createError && (
        <Text tone="muted" className="text-sm text-[color:var(--color-danger)]">
          {createError}
        </Text>
      )}
      {/* TOP: Planificador semanal / mensual (adaptable) */}
      {/* Sin `overflow-hidden`: la tarjeta del planificador ya se dimensiona a su contenido
          y el recorte solo servía para esconder lo que no cupiera. */}
      <div className="h-auto w-full shrink-0">
        <WeeklyPlannerContainer
          sessions={sessions ?? []}
          selectedSessionId={editorSessionId ?? null}
          onSelectSession={setSelectedSessionId}
          onCreateSession={onCreateSession}
          creating={createSession.isPending}
        />
      </div>
      {/* BOTTOM: Editor de sesión detallado */}
      {/* El editor pide 420px como mínimo y crece con el hueco disponible. Sin recorte: lo
          que sobresalga se alcanza scrolleando la página, no se esconde. */}
      <div className="flex min-h-[420px] flex-1 flex-col">
        <SessionEditorContainer sessionId={editorSessionId} />
      </div>
    </div>
  );
}
