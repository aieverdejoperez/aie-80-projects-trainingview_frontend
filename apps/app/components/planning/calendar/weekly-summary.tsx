'use client';

// R011 Calendar — pila de tarjetas resumen semanal (lateral derecho del multi-week).
// Cada card replica el patrón Figma: Duration / Distance / TSS / Sessions + barras de
// distribución por día + Feedback SIKU. Soporta modo colapsado a strip vertical.

import { getWeekSummary } from '@/lib/data/calendar-mocks';
import { useCalendarStore } from '@/lib/data/calendar-store';
import { addDays, formatTotalsHours, startOfWeek } from '@/lib/data/calendar-utils';
import { ChevronLeft, ChevronRight, PanelRight, Sparkles } from 'lucide-react';

interface WeeklySummaryStackProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

export function WeeklySummaryStack({ collapsed = false, onToggle }: WeeklySummaryStackProps) {
  const currentDate = useCalendarStore((s) => s.currentDate);
  const weeksVisible = useCalendarStore((s) => s.weeksVisible);
  const monday = startOfWeek(currentDate);
  const weeks = Array.from({ length: weeksVisible }, (_, i) => addDays(monday, i * 7));

  if (collapsed) {
    return (
      <aside
        className="sticky top-20 flex h-fit flex-col items-center gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] py-3"
        data-component-id="CMP-R011.C001-CAL-WeeklySummaryStack"
        data-collapsed="true"
        aria-label="Resúmenes semanales (colapsados)"
      >
        <button
          type="button"
          onClick={onToggle}
          aria-label="Expandir resúmenes semanales"
          aria-expanded="false"
          title="Expandir resúmenes"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition outline-none hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
        >
          <ChevronLeft size={14} strokeWidth={1.75} />
        </button>
        <PanelRight
          size={16}
          strokeWidth={1.5}
          className="text-[color:var(--color-text-faint)]"
          aria-hidden
        />
        <span
          className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[color:var(--color-text-faint)]"
          style={{ writingMode: 'vertical-rl' }}
        >
          Resumen
        </span>
      </aside>
    );
  }

  return (
    <aside
      className="flex flex-col gap-3"
      data-component-id="CMP-R011.C001-CAL-WeeklySummaryStack"
      aria-label="Resúmenes semanales"
    >
      {onToggle && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onToggle}
            aria-label="Colapsar resúmenes semanales"
            aria-expanded="true"
            title="Colapsar resúmenes"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition outline-none hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
          >
            <ChevronRight size={14} strokeWidth={1.75} />
          </button>
        </div>
      )}
      {weeks.map((w) => (
        <WeekSummaryCard key={w.toISOString()} weekStart={w} />
      ))}
    </aside>
  );
}

function WeekSummaryCard({ weekStart }: { weekStart: Date }) {
  const summary = getWeekSummary(weekStart);
  const maxTss = Math.max(...summary.distribution.map((d) => d.tss), 1);

  return (
    <article
      className="flex flex-col gap-4 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5"
      data-component-id="CMP-R011.C001-CAL-WeekSummaryCard"
    >
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            Resumen
          </span>
          <span className="text-[11px] text-[color:var(--color-text-faint)]">·</span>
          <span className="text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
            Semana {summary.weekNumber}
          </span>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <Metric label="Duration" value={formatTotalsHours(summary.totals.durationMin)} unit="hrs" />
        <Metric label="Distance" value={String(summary.totals.distanceKm)} unit="km" />
        <Metric label="Load Training" value={String(summary.totals.tss)} unit="TSS" />
        <Metric label="Sesiones" value={String(summary.totals.sessions)} unit="" />
      </div>

      <div>
        <div className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Distribución semanal
        </div>
        <div className="flex h-[80px] items-end gap-1.5">
          {summary.distribution.map((d) => {
            const h = Math.max(8, (d.tss / maxTss) * 70);
            return (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t-md tv-bar-grow"
                  style={{
                    height: `${h}px`,
                    background:
                      'linear-gradient(180deg, var(--color-primary), var(--color-primary-light))',
                    opacity: d.tss === 0 ? 0.18 : 0.92,
                  }}
                  title={`${d.tss} TSS`}
                />
                <span className="font-mono text-[9px] uppercase text-[color:var(--color-text-faint)]">
                  {d.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {summary.sikuFeedback && (
        <div className="flex gap-3 rounded-lg border border-[color:var(--color-accent-soft)] bg-[color:var(--color-accent-soft)]/40 p-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent)]">
            <Sparkles size={13} strokeWidth={2} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-accent)]">
              Feedback SIKU
            </span>
            <p className="text-[11.5px] leading-[1.45] text-[color:var(--color-text)]">
              {summary.sikuFeedback}
            </p>
          </div>
        </div>
      )}
    </article>
  );
}

function Metric({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      <div className="flex items-baseline gap-1">
        <span className="font-[family-name:var(--font-display)] text-[20px] font-bold leading-none text-[color:var(--color-text-strong)]">
          {value}
        </span>
        {unit && (
          <span className="font-mono text-[10px] text-[color:var(--color-text-muted)]">{unit}</span>
        )}
      </div>
    </div>
  );
}
