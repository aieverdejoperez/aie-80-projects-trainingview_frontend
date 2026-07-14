'use client';

// figma-frame: /season/[seasonSlug]/sessions/editor
// session-editor-view.tsx — visual PURO de la pantalla SESSIONS (editor SIKU).
//
// Recibe SessionEditorViewProps y emite eventos; NO importa store ni api/ (guard B8).
// Nota: los sub-componentes (SessionEditorHeader, SessionEditorTabs, SessionStructurePanel,
// SikuChatPanel, …) todavía leen useSessionEditorStore internamente — su conversión a props
// es la siguiente capa del split (este view ya está limpio; sus hijos aún no). El archivo
// del view cumple B8.

import { SessionEditorHeader } from '@/components/sesiones/session-editor-header';
import { SessionEditorTabs } from '@/components/sesiones/session-editor-tabs';
import { SessionStructurePanel } from '@/components/sesiones/session-structure-panel';
import { SessionTabPlaceholder } from '@/components/sesiones/session-tab-placeholder';
import { SikuChatPanel } from '@/components/sesiones/siku-chat-panel';
import type { EditorTab } from '@/lib/data/session-editor-types';
import { Activity, BarChart3, Dumbbell, Map as MapIcon } from 'lucide-react';
import type { SessionApiSync, SessionEditorViewProps } from './session-editor-view-props';

function RightPanelBody({ tab }: { tab: EditorTab }) {
  switch (tab) {
    case 'training':
      return <SessionStructurePanel variant="embedded" />;
    case 'activity':
      return (
        <SessionTabPlaceholder
          variant="embedded"
          title="Activity Live"
          description="Aquí verás el registro en tiempo real (HR, pace, distancia, lap split) cuando ejecutes la sesión con un dispositivo conectado."
          icon={<Activity className="h-6 w-6" aria-hidden />}
          ctaLabel="Conectar dispositivo"
          bullets={[
            'Sincroniza con Garmin / Wahoo / Strava (tras onboarding integraciones).',
            'Live recording con auto-lap por bloque planificado.',
            'Análisis post-actividad: % cumplimiento por zona, desviación pace.',
          ]}
        />
      );
    case 'exercises':
      return (
        <SessionTabPlaceholder
          variant="embedded"
          title="Ejercicios y biblioteca técnica"
          description="Vincula ejercicios técnicos (drill swimming, cadencia ciclismo, fuerza) a cada bloque para que SIKU los considere en la generación."
          icon={<Dumbbell className="h-6 w-6" aria-hidden />}
          ctaLabel="Explorar ejercicios"
          bullets={[
            'Catálogo 8 deportes · 12 categorías técnicas.',
            'Drag & drop al panel principal de bloques.',
            'Vídeos demostración + variantes por nivel.',
          ]}
        />
      );
    case 'tracks':
      return (
        <SessionTabPlaceholder
          variant="embedded"
          title="Tracks · rutas y circuitos"
          description="Asigna una ruta GPX al bloque correspondiente. Se sincroniza automáticamente con los rangos de altimetría / segmentos."
          icon={<MapIcon className="h-6 w-6" aria-hidden />}
          ctaLabel="Importar GPX"
          bullets={[
            'Mis rutas guardadas + Strava segments.',
            'Renderizado mapa + perfil altimétrico.',
            'Vinculación automática a bloques de carrera / ciclismo.',
          ]}
        />
      );
    case 'report':
      return (
        <SessionTabPlaceholder
          variant="embedded"
          title="Report · análisis y feedback"
          description="Una vez completada, SIKU compara plan vs ejecución y propone los siguientes pasos para tu temporada."
          icon={<BarChart3 className="h-6 w-6" aria-hidden />}
          ctaLabel="Ver ejemplo de reporte"
          bullets={[
            'Cumplimiento por zona (TIZ).',
            'Variación pace / FC vs plan.',
            'Recomendaciones automáticas para los próximos 7 días.',
          ]}
        />
      );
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
  const { activeTab, apiSync } = props;

  return (
    <main
      id="page-r012-session-editor"
      data-page-id="PAGE-R012.C001-session-editor"
      data-figma-frame="R012.C001"
      className="flex h-full min-h-[640px] flex-col gap-3"
    >
      <SessionEditorHeader />
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(360px,440px)_1fr]">
        <SikuChatPanel />
        <SessionRightPanel tab={activeTab} />
      </div>
      <ApiSyncHint apiSync={apiSync} />
    </main>
  );
}

function ApiSyncHint({ apiSync }: { apiSync: SessionApiSync }) {
  const label =
    apiSync === 'loading'
      ? 'Sincronizando con el contrato…'
      : apiSync === 'error'
        ? 'Contrato training-sessions no disponible'
        : apiSync === 'ready'
          ? 'Contrato training-sessions OK'
          : 'Editor local (sin sesión cargada)';
  return (
    <span
      className="self-center font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]"
      title="Estado del endpoint GET training-sessions/{id} (MSW en dev)"
    >
      {label}
    </span>
  );
}
