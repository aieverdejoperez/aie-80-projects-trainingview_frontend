// @ts-nocheck
'use client';

// PAGE-R012.C001 — planificador semanal + editor de la sesión prescriptiva + Modal de creación.

import { NewSessionModal } from '@/components/planning/calendar/new-session-modal';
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
  useSessionsQuery,
} from '@/features/planning/sessions';
import { useAthleteProfileQuery } from '@/shared/athlete-profile';
import { ROUTES } from '@/lib/routes/gen';
import { AutoSkeleton, Spinner, Text } from '@/shared/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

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

  const { data: sessions, isLoading, isError } = useSessionsQuery({ seasonId });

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
  //
  // Si NO hay ninguna, se devuelve null y el editor enseña su estado vacío. Antes caía
  // a un id escrito a mano (`sess-lun-1`) que venía de una fixture retirada: mientras el
  // listado traía algo no se notaba, pero en cuanto puede venir vacío —un atleta sin
  // sesiones esta semana, un sujeto recién elegido— la pantalla pedía una sesión
  // inexistente y comía un 404. Inventarse un id nunca es un valor por defecto válido:
  // el vacío es un estado legítimo y hay que decirlo, no taparlo.
  const editorSessionId = useMemo(() => {
    if (selectedSessionId) return selectedSessionId;
    const ordered = (sessions ?? [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    // `undefined` y no `null`: es lo que el editor ya entiende como "no hay sesión que
    // abrir" (`sessionId?: string`), y así no se pide un detalle que no existe.
    return ordered[0]?.id;
  }, [sessions, selectedSessionId]);

  if ((seasonList.isPending && !seasonList.data) || (Boolean(seasonId) && isLoading && !sessions)) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner size="lg" className="text-primary" />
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

      {/* Modal de Creación Rápida de Sesión / Deporte / Biblioteca */}
      <NewSessionModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
