'use client';

// figma-frame: /season/[seasonSlug]/sessions/editor
// session-editor-view.tsx — visual PURO de la pantalla SESSIONS (editor SIKU).
//
// Recibe SessionEditorViewProps y emite eventos; NO importa store ni api/ (guard B8).
// Nota: los sub-componentes (SessionEditorHeader, SessionEditorTabs, SessionStructurePanel,
// SikuChatPanel, …) todavía leen useSessionEditorStore internamente — su conversión a props
// es la siguiente capa del split (este view ya está limpio; sus hijos aún no). El archivo
// del view cumple B8.

import { SessionChartTab } from '@/components/sesiones/session-chart-tab';
import { SessionEditorHeader } from '@/components/sesiones/session-editor-header';
import { SessionEditorTabs } from '@/components/sesiones/session-editor-tabs';
import { SessionMaterialTab } from '@/components/sesiones/session-material-tab';
import { SessionPerformanceTab } from '@/components/sesiones/session-performance-tab';
import { SessionSocialTab } from '@/components/sesiones/session-social-tab';
import { SessionStructurePanel } from '@/components/sesiones/session-structure-panel';
import { SessionSummaryTab } from '@/components/sesiones/session-summary-tab';
import { SessionTracksTab } from '@/components/sesiones/session-tracks-tab';
import { SikuChatPanel } from '@/components/sesiones/siku-chat-panel';
import type { EditorTab } from '@/lib/data/session-editor-types';
import { AutoSkeleton } from '@/shared/ui';
import type { SessionApiSync, SessionEditorViewProps } from './session-editor-view-props';

function RightPanelBody({ tab }: { tab: EditorTab }) {
  switch (tab) {
    case 'summary':
      return <SessionSummaryTab />;
    case 'training':
      return <SessionStructurePanel variant="embedded" />;
    case 'siku':
      return (
        <div className="flex-1 p-4 lg:hidden h-[600px]">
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

function SessionRightPanel({ tab }: { tab: EditorTab }) {
  return (
    <section
      data-component-id="CMP-R012.C001-EDITOR-RightPanel"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
    >
      <SessionEditorTabs />
      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className="flex min-h-0 flex-1 flex-col"
      >
        <RightPanelBody tab={tab} />
      </div>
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
      className="flex h-full min-h-[640px] flex-col gap-3"
    >
      <SessionEditorHeader />
      <div className="flex min-h-0 flex-1 gap-4">
        {isChatOpen && (
          <div className="hidden lg:flex lg:w-[400px] shrink-0 flex-col">
            <SikuChatPanel />
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <SessionRightPanel tab={activeTab} />
        </div>
        {/* Futuro panel de biblioteca dedicado (isLibraryOpen). 
            Actualmente la biblioteca vive en RightPanelBody (tab === 'exercises'). 
            Dejamos el condicional preparado. */}
        {isLibraryOpen && (
          <div className="hidden lg:flex lg:w-[400px] shrink-0 flex-col bg-muted/20 border rounded-[var(--radius-xl)] overflow-hidden">
            {/* Componente de Biblioteca independiente iría aquí si el diseño lo separa del main panel */}
          </div>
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
  if (apiSync === 'loading') {
    return <span className="self-center font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]">Cargando…</span>;
  }
  const label =
    apiSync === 'error'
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
