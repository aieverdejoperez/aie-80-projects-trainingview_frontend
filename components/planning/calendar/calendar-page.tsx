'use client';

// R011 Calendar — orquestador de la página /planning/calendario.
// Combina header compacto + race countdown + toolbar sticky + vista activa + summary lateral
// + métricas + drawer detalle + modal alta + atajos de teclado.

import { useCalendarStore } from '@/lib/data/calendar-store';
import { useCallback, useEffect, useState } from 'react';
import { CalendarHeader } from './calendar-header';
import { CalendarToolbar } from './calendar-toolbar';
import { MetricsPanel } from './metrics-panel';
import { NewSessionModal } from './new-session-modal';
import { RaceCountdown } from './race-countdown';
import { SessionDetailPanel } from './session-detail-panel';
import { useCalendarShortcuts } from './use-calendar-shortcuts';
import { DayView, ListView, MonthView, MultiWeekView, YearView } from './views';
import { WeeklySummaryStack } from './weekly-summary';

export function CalendarPage() {
  const view = useCalendarStore((s) => s.view);
  const hydrate = useCalendarStore((s) => s.hydrate);
  const hydrated = useCalendarStore((s) => s.hydrated);
  const [creatorOpen, setCreatorOpen] = useState(false);
  const [creatorDate, setCreatorDate] = useState<string | undefined>(undefined);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const openCreator = useCallback((dateISO?: string) => {
    setCreatorDate(dateISO);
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
      <CalendarHeader onNewSession={openCreatorVoid} />
      <RaceCountdown />
      <CalendarToolbar />

      {!hydrated ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-16 text-center text-[12.5px] text-[color:var(--color-text-muted)]">
          Cargando calendario…
        </div>
      ) : (
        <>
          {view === 'week' && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0">
                <MultiWeekView onCreate={openCreator} />
              </div>
              <div className="min-w-0">
                <WeeklySummaryStack />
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

      <SessionDetailPanel />
      <NewSessionModal
        open={creatorOpen}
        initialDate={creatorDate}
        onClose={() => setCreatorOpen(false)}
      />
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
