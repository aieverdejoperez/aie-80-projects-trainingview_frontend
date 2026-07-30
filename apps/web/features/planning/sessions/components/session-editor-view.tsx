'use client';

// figma-frame: 18869-28288 (sesión seleccionada) · 18869-31823 (chat SIKU abierto)
// session-editor-view.tsx — visual PURO de la pantalla SESSIONS (editor SIKU).
//
// Recibe SessionEditorViewProps y emite eventos; NO importa store ni api/ (guard B8).
// Nota: los sub-componentes (SessionEditorHeader, SessionEditorTabs, SessionStructurePanel,
// SikuChatPanel, SikuPromptBar, SessionZoneBar…) todavía leen useSessionEditorStore
// internamente — su conversión a props es la siguiente capa del split (este view ya está
// limpio; sus hijos aún no). El archivo del view cumple B8.
//
// Composición según Figma: UNA tarjeta con la sesión (pastillas de tab · cabecera con
// deporte y métricas · barra de zonas · cuerpo · barra de prompt a SIKU). Al abrir el chat
// (18869:31823) la fila se parte en dos tarjetas: chat a la izquierda, sesión a la derecha,
// y la barra de prompt desaparece porque el chat ya tiene su propio input.

import { SessionChartTab } from '@/components/sesiones/session-chart-tab';
import { SessionEditorHeader } from '@/components/sesiones/session-editor-header';
import { EDITOR_TABPANEL_ID, SessionEditorTabs } from '@/components/sesiones/session-editor-tabs';
import { SessionMaterialTab } from '@/components/sesiones/session-material-tab';
import { SessionPerformanceTab } from '@/components/sesiones/session-performance-tab';
import { SessionSocialTab } from '@/components/sesiones/session-social-tab';
import { SessionStructurePanel } from '@/components/sesiones/session-structure-panel';
import { SessionSummaryTab } from '@/components/sesiones/session-summary-tab';
import { SessionTracksTab } from '@/components/sesiones/session-tracks-tab';
import { SessionZoneBar } from '@/components/sesiones/session-zone-bar';
import { SikuChatPanel } from '@/components/sesiones/siku-chat-panel';
import { SikuPromptBar } from '@/components/sesiones/siku-prompt-bar';
import type { EditorTab } from '@/lib/data/session-editor-types';
import type { SessionApiSync, SessionEditorViewProps } from './session-editor-view-props';

function RightPanelBody({ tab }: { tab: EditorTab }) {
  switch (tab) {
    case 'summary':
      return <SessionSummaryTab />;
    case 'training':
      return <SessionStructurePanel variant="embedded" />;
    // Ya no hay pastilla "Siku" en la fila de tabs (el chat se abre desde la barra de
    // prompt y vive en su propia tarjeta), pero `siku` sigue siendo un `EditorTab` válido:
    // el caso se mantiene para que el switch sea exhaustivo y por si se activa por código.
    case 'siku':
      return (
        <div className="min-h-[320px] flex-1">
          <SikuChatPanel />
        </div>
      );
    case 'social':
      return <SessionSocialTab />;
    case 'tracks':
      return <SessionTracksTab />;
    case 'chart':
      return <SessionChartTab />;
    case 'performance':
      return <SessionPerformanceTab />;
    case 'material':
      return <SessionMaterialTab />;
  }
}

function SessionCardPanel({ tab, showPromptBar }: { tab: EditorTab; showPromptBar: boolean }) {
  return (
    <section
      data-component-id="CMP-R012.C001-EDITOR-RightPanel"
      className="flex h-full min-h-0 flex-col gap-3 overflow-hidden rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
    >
      <SessionEditorTabs />
      <SessionEditorHeader />
      <SessionZoneBar />
      {/* Un solo panel, con id estable y `aria-labelledby` apuntando a la pastilla activa.
          El contenido de cada tab hace scroll AQUÍ dentro (`overflow-y-auto` + `min-h-0`):
          así cambiar de pestaña no altera la altura de la tarjeta y la página no se mueve. */}
      <div
        role="tabpanel"
        id={EDITOR_TABPANEL_ID}
        aria-labelledby={`tab-${tab}`}
        // SIN `overscroll-contain`: cortaba el encadenado de scroll, así que con el ratón
        // encima de una pestaña corta (Resumen, Material…) la rueda no hacía nada en vez de
        // pasar el scroll al contenedor de arriba.
        className="flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        <RightPanelBody tab={tab} />
      </div>
      {showPromptBar && <SikuPromptBar />}
    </section>
  );
}

export function SessionEditorView(props: SessionEditorViewProps) {
  const { activeTab, isChatOpen, isLibraryOpen, apiSync, apiErrorMessage } = props;

  return (
    <main
      id="page-r012-session-editor"
      data-page-id="PAGE-R012.C001-session-editor"
      data-figma-frame="R012.C001"
      // `min-h-0` (y no un mínimo en píxeles): con un mínimo alto, planificador + editor
      // sumaban más que la ventana, el <main> de la app entraba en scroll y cualquier foco
      // dentro del editor movía la página. Ahora el editor ocupa el hueco disponible.
      className="flex h-full min-h-0 flex-col gap-2"
    >
      {/* En escritorio, chat y sesión van lado a lado (Figma 18869:31823). En móvil se
          apilan: el chat ya no tiene pastilla propia en la fila de tabs, así que si aquí
          quedara oculto en pantallas pequeñas no habría forma de llegar a él. */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:flex-row lg:overflow-hidden">
        {/* SIKU va SIEMPRE a la izquierda (Figma 18869:31823) y abierto por defecto; se
            cierra desde su propia aspa y se repliega a la barra de SIKU del pie de la
            tarjeta de sesión. En móvil se apila arriba. */}
        {isChatOpen && (
          <div className="flex min-h-[320px] shrink-0 flex-col lg:min-h-0 lg:w-[38%] lg:max-w-[520px]">
            <SikuChatPanel />
          </div>
        )}
        <div className="flex min-h-[420px] min-w-0 flex-1 flex-col lg:min-h-0">
          <SessionCardPanel tab={activeTab} showPromptBar={!isChatOpen} />
        </div>
        {/* Futuro panel de biblioteca dedicado (isLibraryOpen). Actualmente la biblioteca
            vive en RightPanelBody; dejamos el condicional preparado. */}
        {isLibraryOpen && (
          <div className="hidden shrink-0 flex-col overflow-hidden rounded-[16px] border lg:flex lg:w-[400px]" />
        )}
      </div>
      <ApiSyncHint apiSync={apiSync} apiErrorMessage={apiErrorMessage} />
    </main>
  );
}

function ApiSyncHint({
  apiSync,
  apiErrorMessage,
}: { apiSync: SessionApiSync; apiErrorMessage?: string }) {
  const label =
    apiSync === 'loading'
      ? 'Cargando la sesión…'
      : apiSync === 'error'
        ? (apiErrorMessage ?? 'No se pudo cargar la sesión.')
        : apiSync === 'ready'
          ? 'Sesión cargada'
          : 'Editor local (sin sesión cargada)';
  return (
    <span
      className={`self-center font-mono text-3xs uppercase tracking-widest ${
        apiSync === 'error'
          ? 'text-[color:var(--color-danger)]'
          : 'text-[color:var(--color-text-faint)]'
      }`}
      title="Estado del endpoint GET training-sessions/{id}"
    >
      {label}
    </span>
  );
}
