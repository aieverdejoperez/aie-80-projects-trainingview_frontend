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
import { EDITOR_TABPANEL_ID } from '@/components/sesiones/session-editor-tabs';
import { SessionMaterialTab } from '@/components/sesiones/session-material-tab';
import { SessionPerformanceTab } from '@/components/sesiones/session-performance-tab';
import { SessionSocialTab } from '@/components/sesiones/session-social-tab';
import { SessionStructurePanel } from '@/components/sesiones/session-structure-panel';
import { SessionSummaryTab } from '@/components/sesiones/session-summary-tab';
import { SessionTracksTab } from '@/components/sesiones/session-tracks-tab';
import { SessionZoneBar } from '@/components/sesiones/session-zone-bar';
import { SikuChatPanel } from '@/components/sesiones/siku-chat-panel';
import type { EditorTab } from '@/lib/data/session-editor-types';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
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

function SessionCardPanel({ tab }: { tab: EditorTab }) {
  return (
    <section
      data-component-id="CMP-R012.C001-EDITOR-RightPanel"
      className="flex h-full min-h-0 flex-col gap-3 overflow-hidden rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
    >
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
    </section>
  );
}

function SessionPlanSidebar({
  plan,
}: { plan: NonNullable<SessionEditorViewProps['sessionPlan']> }) {
  const t = useDict(PLANNING_DICTIONARIES).library;

  return (
    <section className="flex h-full flex-col gap-4 overflow-y-auto rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-[color:var(--color-text-strong)]">
          Planificación
        </h3>
        {plan.name && (
          <p className="text-xs text-[color:var(--color-text-muted)] line-clamp-2">{plan.name}</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center rounded-md bg-[color:var(--color-surface-muted)] p-2 px-3 text-xs">
          <span className="text-[color:var(--color-text-muted)]">{t.m_duration}</span>
          <span className="font-medium text-[color:var(--color-text-strong)]">
            {plan.durationMinutes} min
          </span>
        </div>
        {plan.distanceKm != null && plan.distanceKm > 0 && (
          <div className="flex justify-between items-center rounded-md bg-[color:var(--color-surface-muted)] p-2 px-3 text-xs">
            <span className="text-[color:var(--color-text-muted)]">{t.m_distance}</span>
            <span className="font-medium text-[color:var(--color-text-strong)]">
              {plan.distanceKm} km
            </span>
          </div>
        )}
      </div>

      {plan.zones && plan.zones.length > 0 && (
        <div className="mt-2 flex flex-col gap-2">
          <h4 className="text-xs font-semibold text-[color:var(--color-text-strong)]">
            Zonas asignadas
          </h4>
          <div className="flex flex-col gap-1">
            {plan.zones.map((z, idx) => (
              <div
                key={idx}
                className="flex justify-between items-center rounded-md border border-[color:var(--color-border-faint)] p-2 px-3 text-xs"
              >
                <span className="font-medium text-[color:var(--color-text-strong)]">{z.zone}</span>
                <span className="text-[color:var(--color-text-muted)]">
                  {z.minutes != null
                    ? `${z.minutes}'`
                    : z.distanceKm != null
                      ? `${z.distanceKm}km`
                      : '-'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function SessionEditorView(props: SessionEditorViewProps) {
  const { activeTab, isChatOpen, isLibraryOpen, apiSync, apiErrorMessage, sessionPlan } = props;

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
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:flex-row lg:overflow-hidden">
        {sessionPlan && (
          <div className="hidden shrink-0 flex-col overflow-hidden lg:flex lg:w-[240px]">
            <SessionPlanSidebar plan={sessionPlan} />
          </div>
        )}
        <div className="flex min-h-[420px] min-w-0 flex-1 flex-col lg:min-h-0">
          <SessionCardPanel tab={'training'} />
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
  if (apiSync === 'loading') {
    return null;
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
