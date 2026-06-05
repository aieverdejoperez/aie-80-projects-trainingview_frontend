'use client';

// figma-frame: R011.C001
// calendar-view.tsx — visual PURO de la pantalla calendar.
//
// Recibe CalendarViewProps y emite eventos; NO importa store ni api/ (guard B8).
// Nota: los sub-componentes (CalendarHeader, MultiWeekView, MetricsPanel, …) todavía
// leen useCalendarStore internamente — su conversión a props es la siguiente capa del
// split (este view ya está limpio; sus hijos aún no). El archivo del view cumple B8.

import { CalendarHeader } from '@/components/planning/calendar/calendar-header';
import { MetricsPanel } from '@/components/planning/calendar/metrics-panel';
import { MultiWeekView } from '@/components/planning/calendar/views';
import { WeeklySummaryStack } from '@/components/planning/calendar/weekly-summary';
import dynamic from 'next/dynamic';
import type { CalendarApiSync, CalendarViewProps } from './calendar-view-props';

// Vistas no-default: cargan solo cuando el usuario las elige. MultiWeekView (week,
// default) se importa eager para que el primer render no requiera roundtrip de chunk.
const DayView = dynamic(
  () => import('@/components/planning/calendar/views').then((m) => ({ default: m.DayView })),
  { ssr: false },
);
const MonthView = dynamic(
  () => import('@/components/planning/calendar/views').then((m) => ({ default: m.MonthView })),
  { ssr: false },
);
const YearView = dynamic(
  () => import('@/components/planning/calendar/views').then((m) => ({ default: m.YearView })),
  { ssr: false },
);
const ListView = dynamic(
  () => import('@/components/planning/calendar/views').then((m) => ({ default: m.ListView })),
  { ssr: false },
);

// Modal + drawer: solo entran al DOM (y disparan import del chunk) cuando el usuario
// los abre.
const NewSessionModal = dynamic(
  () =>
    import('@/components/planning/calendar/new-session-modal').then((m) => ({
      default: m.NewSessionModal,
    })),
  { ssr: false },
);
const SessionDetailPanel = dynamic(
  () =>
    import('@/components/planning/calendar/session-detail-panel').then((m) => ({
      default: m.SessionDetailPanel,
    })),
  { ssr: false },
);

export function CalendarView(props: CalendarViewProps) {
  const {
    view,
    hydrated,
    summaryCollapsed,
    selectedSessionId,
    creatorOpen,
    creatorDate,
    creatorLane,
    creatorActivity,
    apiSync,
    apiEventCount,
    onCreate,
    onToggleSummary,
    onCloseCreator,
  } = props;

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar"
      data-figma-frame="R011.C001"
      className="flex flex-col gap-5"
    >
      <CalendarHeader />

      {!hydrated ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-16 text-center text-[12.5px] text-[color:var(--color-text-muted)]">
          Cargando calendario…
        </div>
      ) : (
        <>
          {view === 'week' && (
            <div
              className={`grid grid-cols-1 gap-6 ${
                summaryCollapsed
                  ? 'xl:grid-cols-[minmax(0,1fr)_40px]'
                  : 'xl:grid-cols-[minmax(0,1fr)_320px]'
              }`}
            >
              <div className="min-w-0">
                <MultiWeekView onCreate={onCreate} />
              </div>
              <div className="min-w-0">
                <WeeklySummaryStack collapsed={summaryCollapsed} onToggle={onToggleSummary} />
              </div>
            </div>
          )}

          {view === 'day' && <DayView onCreate={onCreate} />}
          {view === 'month' && <MonthView onCreate={onCreate} />}
          {view === 'year' && <YearView />}
          {view === 'list' && <ListView />}

          <MetricsPanel />

          <CalendarFooter apiSync={apiSync} apiEventCount={apiEventCount} />
        </>
      )}

      {selectedSessionId !== null && <SessionDetailPanel />}
      {creatorOpen && (
        <NewSessionModal
          open={creatorOpen}
          initialDate={creatorDate}
          initialActivity={creatorActivity}
          restrictToLane={creatorLane}
          onClose={onCloseCreator}
        />
      )}
    </div>
  );
}

function CalendarFooter({
  apiSync,
  apiEventCount,
}: {
  apiSync: CalendarApiSync;
  apiEventCount: number;
}) {
  return (
    <div className="flex flex-col items-center gap-2 pt-2 pb-4">
      <div
        className="flex flex-wrap items-center justify-center gap-3 text-[10.5px] text-[color:var(--color-text-faint)]"
        aria-hidden
      >
        <span className="font-mono uppercase tracking-[0.1em]">Atajos</span>
        <ShortKey k="T" label="Hoy" />
        <ShortKey k="←/→" label="Navegar" />
        <ShortKey k="1-5" label="Vistas" />
        <ShortKey k="C" label="Crear" />
      </div>
      <ApiSyncHint apiSync={apiSync} apiEventCount={apiEventCount} />
    </div>
  );
}

function ApiSyncHint({
  apiSync,
  apiEventCount,
}: {
  apiSync: CalendarApiSync;
  apiEventCount: number;
}) {
  const label =
    apiSync === 'loading'
      ? 'Sincronizando con el contrato…'
      : apiSync === 'error'
        ? 'Contrato calendar no disponible'
        : `Contrato calendar OK · ${apiEventCount} cabeceras`;
  return (
    <span
      className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
      title="Estado del endpoint GET activities/calendar (MSW en dev)"
    >
      {label}
    </span>
  );
}

function ShortKey({ k, label }: { k: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <kbd className="rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-text-muted)]">
        {k}
      </kbd>
      <span>{label}</span>
    </span>
  );
}
