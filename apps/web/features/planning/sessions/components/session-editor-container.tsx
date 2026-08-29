'use client';

// session-editor-container.tsx — wiring estable de la pantalla SESSIONS (editor SIKU).
//
// Concentra TODA la lógica: store zustand (tab activa, draft) y el contrato
// GET training-sessions/{id} vía useSessionQuery. Renderiza <SessionEditorView/>
// (visual puro).
//
// El editor ya NO abre en blanco: recibe el id de la sesión (de la ruta
// `sessions/editor?id=…` o de la selección del planificador), dispara el detalle y
// vuelca el recurso en el store con `hydrate`. Sin id el store se queda con su
// draft local y el guardado no se ofrece: no hay nada que persistir todavía.

import { subjectId } from '@/lib/coaching/subject';
import { useSubject } from '@/lib/coaching/use-subject';
import { toSessionDraft } from '@/lib/data/session-editor-mappers';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { useEffect, useRef } from 'react';
import { sessionErrorMessage } from '../api/contracts/sessions.contract';
import { useSessionQuery } from '../api/queries';
import { useAthleteZonesQuery } from '../api/queries/use-athlete-zones';
import { SessionEditorView } from './session-editor-view';
import type { SessionApiSync } from './session-editor-view-props';

import type { ProgrammingSessionPlanSnapshot } from '@/features/planning/programming/api/contracts/programming-view.contract';

interface SessionEditorContainerProps {
  /** Id de la sesión a editar. Sin él el editor no tiene recurso que cargar. */
  sessionId?: string;
  sessionPlan?: ProgrammingSessionPlanSnapshot | null;
}

/**
 * Puerta del SUJETO (`lib/coaching/subject.ts`).
 *
 * Con un GRUPO seleccionado la lista de sesiones viene vacía, y la pantalla que monta
 * este editor cae a un id de respaldo cuando no hay ninguna seleccionada: sin este corte,
 * el entrenador vería SU sesión abierta bajo el nombre de un grupo. Es justo el fallo
 * silencioso que el sujeto viene a eliminar.
 */
export function SessionEditorContainer(props: SessionEditorContainerProps) {
  const subject = useSubject();
  return <SessionEditorBoard {...props} />;
}

function SessionEditorBoard({ sessionId, sessionPlan }: SessionEditorContainerProps) {
  const subject = useSubject();
  const activeTab = useSessionEditorStore((s) => s.activeTab);
  const isChatOpen = useSessionEditorStore((s) => s.isChatOpen);
  const isLibraryOpen = useSessionEditorStore((s) => s.isLibraryOpen);
  const hydrate = useSessionEditorStore((s) => s.hydrate);

  const id = sessionId ?? '';
  const sessionApi = useSessionQuery(id);
  const session = sessionApi.data;

  // Opcional: Cargar zonas del atleta si sabemos quién es y qué deporte es
  const athleteId = session?.athleteId ?? subjectId(subject) ?? 'self'; // Fallback al subject
  const sportId = session?.sportId;
  const { data: zonesProfile } = useAthleteZonesQuery(athleteId ?? '', sportId ?? '');
  const topologicalBands = zonesProfile?.topological_bands ?? [];

  const setTopologicalBands = useSessionEditorStore((s) => s.setTopologicalBands);
  useEffect(() => {
    setTopologicalBands(topologicalBands);
  }, [topologicalBands, setTopologicalBands]);

  // Hidratación: SOLO al abrir una sesión distinta. Volcar el detalle en cada
  // refetch (react-query refresca al recuperar el foco) borraría los cambios en
  // curso del editor sin avisar. Las escrituras posteriores las vuelca el propio
  // guardado, que responde el recurso entero.
  const hydratedIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!session || hydratedIdRef.current === session.id) return;
    hydratedIdRef.current = session.id;
    hydrate(toSessionDraft(session));
  }, [session, hydrate]);

  const apiSync: SessionApiSync = !id
    ? 'idle'
    : sessionApi.isPending
      ? 'loading'
      : sessionApi.isError
        ? 'error'
        : 'ready';

  return (
    <SessionEditorView
      activeTab={activeTab}
      isChatOpen={isChatOpen}
      isLibraryOpen={isLibraryOpen}
      apiSync={apiSync}
      apiErrorMessage={sessionApi.isError ? sessionErrorMessage(sessionApi.error) : undefined}
      sessionPlan={sessionPlan}
      topologicalBands={topologicalBands}
    />
  );
}
