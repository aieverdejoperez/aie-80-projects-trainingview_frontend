'use client';

// PAGE-R012.C001-session-editor — orquestador del editor SIKU.
// Estructura:
//   Header (atleta · temporada · fecha · hora + sport profile bar embebido)
//   Grid 2 columnas
//     · Chat SIKU (izq, siempre presente — interlocución cross-tab)
//     · Right panel: Tabs (Training/Activity/Exercises/Tracks/Report) como header del panel
//       + body que cambia según tab activa (Estructura sesión / placeholders)
//
// Layout responsive desktop-first; en <1024px los paneles colapsan a stack vertical.
// Cumple THEME_TOKEN_COMPLIANCE (sólo var() tokens).

import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { Activity, BarChart3, Dumbbell, Map as MapIcon } from 'lucide-react';
import { SessionEditorHeader } from './session-editor-header';
import { SessionEditorTabs } from './session-editor-tabs';
import { SessionStructurePanel } from './session-structure-panel';
import { SessionTabPlaceholder } from './session-tab-placeholder';
import { SikuChatPanel } from './siku-chat-panel';

function RightPanelBody() {
  const tab = useSessionEditorStore((s) => s.activeTab);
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

function SessionRightPanel() {
  const tab = useSessionEditorStore((s) => s.activeTab);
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
        <RightPanelBody />
      </div>
    </section>
  );
}

export function SessionEditorPage() {
  return (
    <main
      id="page-r012-session-editor"
      data-page-id="PAGE-R012.C001-session-editor"
      className="flex h-full min-h-[640px] flex-col gap-3"
    >
      <SessionEditorHeader />
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(360px,440px)_1fr]">
        <SikuChatPanel />
        <SessionRightPanel />
      </div>
    </main>
  );
}
