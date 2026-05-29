'use client';

// R011 Calendar — orquestador de la página /planning/calendario.
// Combina header unificado (contexto + acciones + toolbar) + vista activa
// + summary lateral + métricas + drawer detalle + modal alta + atajos.

import { useCalendarStore } from '@/lib/data/calendar-store';
import type { ActivityType } from '@/lib/data/calendar-types';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { CalendarHeader } from './calendar-header';
import { MetricsPanel } from './metrics-panel';
import { useCalendarShortcuts } from './use-calendar-shortcuts';
import { MultiWeekView } from './views';
import { WeeklySummaryStack } from './weekly-summary';

// Vistas no-default: cargan solo cuando el usuario las elige desde el header.
// MultiWeekView (week, la default) se importa eager para que el primer render
// no requiera roundtrip de chunk.
const DayView = dynamic(() => import('./views').then((m) => ({ default: m.DayView })), {
  ssr: false,
});
const MonthView = dynamic(() => import('./views').then((m) => ({ default: m.MonthView })), {
  ssr: false,
});
const YearView = dynamic(() => import('./views').then((m) => ({ default: m.YearView })), {
  ssr: false,
});
const ListView = dynamic(() => import('./views').then((m) => ({ default: m.ListView })), {
  ssr: false,
});

// Modal + drawer: solo se renderiza cuando el usuario los abre. Hasta entonces,
// no entra al bundle inicial.
const NewSessionModal = dynamic(
  () => import('./new-session-modal').then((m) => ({ default: m.NewSessionModal })),
  { ssr: false },
);
const SessionDetailPanel = dynamic(
  () => import('./session-detail-panel').then((m) => ({ default: m.SessionDetailPanel })),
  { ssr: false },
);

export function CalendarPage() {
  const view = useCalendarStore((s) => s.view);
  const hydrate = useCalendarStore((s) => s.hydrate);
  const hydrated = useCalendarStore((s) => s.hydrated);
  const selectedSessionId = useCalendarStore((s) => s.selectedSessionId);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [creatorDate, setCreatorDate] = useState<string | undefined>(undefined);
  const [creatorLane, setCreatorLane] = useState<0 | 1 | 2 | undefined>(undefined);
  const [creatorActivity, setCreatorActivity] = useState<
    { type: ActivityType; label: string } | undefined
  >(undefined);
  const [summaryCollapsed, setSummaryCollapsed] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Catálogo → calendario: re-abrir modal con la actividad preseleccionada en
  // la fecha originaria, y limpiar la query para que un refresh no la repita.
  useEffect(() => {
    const newSession = searchParams.get('newSession');
    const prefill = searchParams.get('prefill');
    const date = searchParams.get('date') ?? undefined;
    if (newSession && prefill) {
      setCreatorDate(date);
      setCreatorActivity({ type: newSession as ActivityType, label: prefill });
      setCreatorOpen(true);
      router.replace(pathname, { scroll: false });
    }
  }, [searchParams, router, pathname]);

  const openCreator = useCallback((dateISO?: string, lane?: 0 | 1 | 2) => {
    setCreatorDate(dateISO);
    setCreatorLane(lane);
    setCreatorActivity(undefined);
    setCreatorOpen(true);
  }, []);

  const openCreatorVoid = useCallback(() => openCreator(), [openCreator]);

  useCalendarShortcuts({ onNewSession: openCreatorVoid });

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
                <MultiWeekView onCreate={openCreator} />
              </div>
              <div className="min-w-0">
                <WeeklySummaryStack
                  collapsed={summaryCollapsed}
                  onToggle={() => setSummaryCollapsed((c) => !c)}
                />
              </div>
            </div>
          )}

          {view === 'day' && <DayView onCreate={openCreator} />}
          {view === 'month' && <MonthView onCreate={openCreator} />}
          {view === 'year' && <YearView />}
          {view === 'list' && <ListView />}

          <MetricsPanel />

          <ShortcutsHint />
        </>
      )}

      {/* Conditional render: SessionDetailPanel + NewSessionModal solo entran
          al DOM (y disparan import del chunk) cuando el usuario los abre. */}
      {selectedSessionId !== null && <SessionDetailPanel />}
      {creatorOpen && (
        <NewSessionModal
          open={creatorOpen}
          initialDate={creatorDate}
          initialActivity={creatorActivity}
          restrictToLane={creatorLane}
          onClose={() => {
            setCreatorOpen(false);
            setCreatorActivity(undefined);
            setCreatorLane(undefined);
          }}
        />
      )}
    </div>
  );
}

function ShortcutsHint() {
  return (
    <div
      className="flex flex-wrap items-center justify-center gap-3 pt-2 pb-4 text-[10.5px] text-[color:var(--color-text-faint)]"
      aria-hidden
    >
      <span className="font-mono uppercase tracking-[0.1em]">Atajos</span>
      <ShortKey k="T" label="Hoy" />
      <ShortKey k="←/→" label="Navegar" />
      <ShortKey k="1-5" label="Vistas" />
      <ShortKey k="C" label="Crear" />
    </div>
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
