'use client';
import { cn } from '@/lib/utils/cn';
import { ActivityVisibilityControl } from './activity-visibility-control';
// figma-frame: /season/[seasonSlug]/calendar
// calendar-view.tsx — visual PURO de la pantalla calendar (Figma node 17183-36319).
//
// Recibe CalendarViewProps y emite eventos; NO importa store ni api/ (guard B8). El diseño
// es de dos columnas: grid de MES (cabeceras L M X J V S D + celdas de día con chips de
// sesión) a la izquierda + sidebar de DETALLE del día a la derecha (sesiones, KPIs, zonas,
// estado de forma, resumen de semana). Copy por useDict, tokens var(--*), primitivas
// canónicas. Geometría/colores fieles al frame (sidebar 380px, grid 6×7, chip icono+texto).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { tabPanelProps } from '@/shared/ui';
import { useState } from 'react';
import type { CalendarLoadLevel, CalendarViewProps, CalendarViewTab } from './calendar-view-props';

import { ApiSyncHint } from './api-sync-hint';
import { DayDetail } from './calendar-day-detail';
import { MonthGrid } from './calendar-grid';
import { CalendarHeader } from './calendar-header';
const LOAD_TONE: Record<CalendarLoadLevel, 'danger' | 'primary' | 'neutral'> = {
  alta: 'danger',
  media: 'primary',
  baja: 'neutral',
};

export function CalendarView(props: CalendarViewProps) {
  const {
    dateRangeLabel,
    activeTab,
    monthGrid,
    dayDetail,
    dayLoading,
    apiSync,
    apiEventCount,
    onChangeTab,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
    onFilterChange,
    onMoveEvent,
    onSelectActivity,
    selectedActivityId,
    activityVisibility,
    activityVisibilityLoading,
    activityVisibilityChanging,
    activityVisibilityError,
    onChangeActivityVisibility,
    onCloseDayDetail,
    sikuSlot,
    librarySlot,
    onCreateFromTemplate,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const [sidebarTab, setSidebarTab] = useState<'resumen' | 'siku' | 'biblioteca'>('resumen');

  // El panel de la derecha siempre existe ahora para albergar SIKU y Biblioteca,
  // cumpliendo con el requisito de que siempre esté visible.
  const showDayPanel = true;

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar"
      data-figma-frame="17183-36319"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      <CalendarHeader
        dateRangeLabel={dateRangeLabel}
        activeTab={activeTab}
        periodLabel={props.periodLabel}
        onPrevPeriod={props.onPrevPeriod}
        onNextPeriod={props.onNextPeriod}
        onChangeTab={onChangeTab}
        onFilterChange={onFilterChange}
      />

      {/* EL PANEL QUE GOBIERNA LA PESTAÑA. Las tres pestañas cambian de RUTA, así que cada
          vista (calendario, semana, mes) pinta su propio panel con el mismo par de
          identificadores; sin esto el `aria-controls` de la barra apuntaría a un id que no
          existe en el árbol, que es peor que no anunciarlo. */}
      <div {...tabPanelProps('calendar', activeTab)} className="flex flex-col gap-6">
        {apiSync === 'error' ? (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
            {t.sync_error}
          </div>
        ) : (
          <div className="flex flex-col gap-6 w-full">
            {/* Layout de dos columnas SÓLO cuando hay un día abierto.
              Sin día elegido no se pinta una tarjeta vacía diciendo «selecciona un día»:
              esa frase no informa de nada —ya se sabe que hay que pulsar un día— y ocupa
              380 px permanentes que el mes puede usar. Y tampoco se rellena el hueco con
              un resumen de temporada: esa barra repetía cifras que ya cuenta Rendimiento
              y las contaba peor (distancia y carga media a 0 porque nadie las produce).
              El panel aparece AL PULSAR y el calendario recupera el ancho al cerrarlo. */}
            <div
              className={cn(
                'grid grid-cols-1 gap-6 items-start w-full',
                showDayPanel && 'lg:grid-cols-[1fr_380px]',
              )}
            >
              {/* Columna izquierda: Grid de mes */}
              <div className="flex flex-col gap-6 w-full">
                {apiSync === 'loading' ? (
                  <div className="px-6 py-24 text-center text-xs text-[color:var(--color-text-muted)] bg-[color:var(--color-surface)] rounded-xl border border-[color:var(--color-card-border)]">
                    {t.sync_loading}
                  </div>
                ) : (
                  <MonthGrid
                    grid={monthGrid}
                    dayDetail={dayDetail}
                    onSelectDay={onSelectDay}
                    onExpandDay={onExpandDay}
                    onCreate={onCreate}
                    onCreateFromTemplate={onCreateFromTemplate}
                    onOpenSession={onOpenSession}
                    onMoveEvent={onMoveEvent}
                    onSelectActivity={onSelectActivity}
                  />
                )}
              </div>

              {/* Columna derecha: detalle del día. Sólo existe cuando hay algo que enseñar. */}
              <div
                className={cn(
                  'flex-col gap-4 w-full sticky top-6 self-start',
                  showDayPanel ? 'flex' : 'hidden',
                )}
                style={{ height: 'calc(100vh - 3rem)' }}
              >
                {/* Tabs Header */}
                <div className="flex gap-1 p-1 bg-[color:var(--color-surface-muted)] rounded-xl border border-[color:var(--color-border)] shrink-0">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setSidebarTab('resumen')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setSidebarTab('resumen');
                    }}
                    className={cn(
                      'flex-1 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors text-center cursor-pointer',
                      sidebarTab === 'resumen'
                        ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                        : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
                    )}
                  >
                    Resumen
                  </div>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setSidebarTab('siku')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setSidebarTab('siku');
                    }}
                    className={cn(
                      'flex-1 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors text-center cursor-pointer',
                      sidebarTab === 'siku'
                        ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                        : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
                    )}
                  >
                    SIKU
                  </div>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setSidebarTab('biblioteca')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setSidebarTab('biblioteca');
                    }}
                    className={cn(
                      'flex-1 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors text-center cursor-pointer',
                      sidebarTab === 'biblioteca'
                        ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                        : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
                    )}
                  >
                    BIBLIOTECA
                  </div>
                </div>

                {/* Tab Content */}
                <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 bg-[color:var(--color-surface)] rounded-2xl border border-[color:var(--color-border)]">
                  {sidebarTab === 'resumen' && (
                    <>
                      {!dayDetail && !dayLoading ? (
                        <div className="flex flex-col items-center justify-center h-full p-8 text-center text-[color:var(--color-text-muted)]">
                          <p className="text-sm">
                            Selecciona un día en el calendario para ver el resumen de la jornada.
                          </p>
                        </div>
                      ) : (
                        <DayDetail
                          detail={dayDetail}
                          loading={dayLoading}
                          onOpenSession={onOpenSession}
                          onCloseDayDetail={onCloseDayDetail}
                        />
                      )}
                      {selectedActivityId && onChangeActivityVisibility ? (
                        <ActivityVisibilityControl
                          visibility={activityVisibility}
                          loading={activityVisibilityLoading ?? false}
                          changing={activityVisibilityChanging ?? false}
                          error={activityVisibilityError ?? false}
                          labels={{
                            inherit: t.visibility_inherit,
                            public: t.visibility_public,
                            private: t.visibility_private,
                            loading: t.visibility_loading,
                            saving: t.visibility_saving,
                            error: t.visibility_error,
                            label: t.visibility_activity_label,
                            origin: {
                              activity: t.visibility_origin_activity,
                              planification: t.visibility_origin_planification,
                              season: t.visibility_origin_season,
                              safe_default: t.visibility_origin_safe_default,
                            },
                            safeDefault: t.visibility_safe_default,
                          }}
                          onChange={onChangeActivityVisibility}
                        />
                      ) : null}
                    </>
                  )}
                  {sidebarTab === 'siku' && sikuSlot}
                  {sidebarTab === 'biblioteca' && librarySlot}
                </div>
              </div>
            </div>

            {/* El estado de sincronización vive FUERA del panel del día: es de la pantalla
                entera, y colgado del panel desaparecía en cuanto se cerraba el detalle. */}
            <div className="text-right px-1">
              <ApiSyncHint apiSync={apiSync} apiEventCount={apiEventCount} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Cabecera ────────────────────────────────────────────────────────────────────

export const VIEW_TABS: CalendarViewTab[] = ['month', 'week'];
