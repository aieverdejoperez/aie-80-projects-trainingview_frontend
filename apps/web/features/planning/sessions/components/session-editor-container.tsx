'use client';

// session-editor-container.tsx — wiring estable de la pantalla SESSIONS (editor SIKU).
//
// Concentra TODA la lógica: store zustand (tab activa del panel derecho) y el contrato
// GET training-sessions/{id} vía useSessionQuery (capa API-ready). Renderiza
// <SessionEditorView/> (visual puro).
//
// Nota de migración (finding): el editor rico (header, bloques V6, chat SIKU, totales)
// se alimenta del store local (lib/data/session-editor-store → session-editor-mocks) que
// arranca con emptyDraft() SIN id de sesión proveniente de la ruta. El contrato
// (getSession/listSessions/updateSession) ya existe, pero el legacy nunca cableó un id
// de sesión (la ruta /planning/sessions abre el editor en blanco). Por eso NO se hace un
// swap store→contrato lossy: useSessionQuery se cablea como capa API-ready y solo dispara
// fetch cuando el store expone un draft.id real (sesión persistida). Mientras tanto el
// render sigue su fuente actual (store). El swap completo requiere: (1) ruta con sessionId
// (p.ej. /planning/sessions/editor/{id}), (2) hidratar el store desde getSession. Queda
// como finding, no se falsea aquí.

import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { useSessionQuery } from '../api/queries';
import { SessionEditorView } from './session-editor-view';
import type { SessionApiSync } from './session-editor-view-props';

export function SessionEditorContainer() {
  const activeTab = useSessionEditorStore((s) => s.activeTab);
  const isChatOpen = useSessionEditorStore((s) => s.isChatOpen);
  const isLibraryOpen = useSessionEditorStore((s) => s.isLibraryOpen);
  // draft.id es el candidato a id de sesión; vacío hasta que se cargue/persista una sesión.
  const sessionId = useSessionEditorStore((s) => s.draft.id) ?? '';

  // Capa API-ready: useSessionQuery está deshabilitado (enabled: Boolean(id)) mientras no
  // haya un id real, por lo que arranca en 'idle' sin pegar a la red.
  const sessionApi = useSessionQuery(sessionId);
  const apiSync: SessionApiSync = !sessionId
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
    />
  );
}
