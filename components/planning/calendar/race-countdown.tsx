'use client';

// R011 Calendar — banner compacto con la próxima carrera, días restantes y % de plan completado.
// Visible solo si la temporada activa tiene `goal` definido.

import { getSeasons } from '@/lib/data/calendar-mocks';
import { useCalendarStore } from '@/lib/data/calendar-store';
import { parseISODate } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import { Flag, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const DISMISS_KEY = 'tv:r011:race-countdown-dismissed';

export function RaceCountdown() {
  const seasonId = useCalendarStore((s) => s.seasonId);
  const [dismissed, setDismissed] = useState<boolean>(false);

  useEffect(() => {
    setDismissed(window.sessionStorage.getItem(DISMISS_KEY) === '1');
  }, []);

  const season = getSeasons().find((s) => s.id === seasonId);
  const goal = season?.goal;
  if (!goal || dismissed) return null;

  const target = parseISODate(goal.date);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - now.getTime();
  const days = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  if (days < 0) return null;

  const seasonStart = parseISODate(season!.startDate);
  const totalSpan = target.getTime() - seasonStart.getTime();
  const elapsed = now.getTime() - seasonStart.getTime();
  const progressPct = Math.min(100, Math.max(0, (elapsed / totalSpan) * 100));

  const handleDismiss = () => {
    window.sessionStorage.setItem(DISMISS_KEY, '1');
    setDismissed(true);
  };

  const tone = days <= 14 ? 'urgent' : days <= 60 ? 'near' : 'far';

  return (
    <section
      className={cn(
        'relative flex items-center gap-4 rounded-xl border px-5 py-3 tv-row-in',
        tone === 'urgent' &&
          'border-[color-mix(in_oklch,var(--color-warn)_28%,transparent)] bg-[color-mix(in_oklch,var(--color-warn)_8%,var(--color-surface))]',
        tone === 'near' &&
          'border-[color:var(--color-accent-soft)] bg-[color-mix(in_oklch,var(--color-accent)_5%,var(--color-surface))]',
        tone === 'far' && 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]',
      )}
      data-component-id="CMP-R011.C001-CAL-RaceCountdown"
      aria-label={`Próxima carrera: ${goal.name}`}
    >
      <span
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
          tone === 'urgent' &&
            'bg-[color-mix(in_oklch,var(--color-warn)_18%,transparent)] text-[color:var(--color-warn)]',
          tone === 'near' && 'bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent)]',
          tone === 'far' &&
            'bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]',
        )}
      >
        <Flag size={18} strokeWidth={1.75} />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            Próximo objetivo
          </span>
          <span className="text-[color:var(--color-text-faint)]">·</span>
          <span className="text-[12px] text-[color:var(--color-text-muted)]">
            {target.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
        </div>
        <span className="truncate text-[14.5px] font-semibold text-[color:var(--color-text-strong)]">
          {goal.name}
        </span>
        <div className="mt-1 flex items-center gap-3">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
            <div
              className="h-full rounded-full tv-bar-grow"
              style={{
                width: `${progressPct}%`,
                background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
              }}
            />
          </div>
          <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
            {Math.round(progressPct)}%
          </span>
        </div>
      </div>

      <div className="flex flex-col items-end leading-none">
        <span
          className={cn(
            'font-[family-name:var(--font-display)] text-[32px] font-bold tracking-[-0.02em]',
            tone === 'urgent' && 'text-[color:var(--color-warn)]',
            tone === 'near' && 'text-[color:var(--color-accent)]',
            tone === 'far' && 'text-[color:var(--color-text-strong)]',
          )}
        >
          {days}
        </span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[color:var(--color-text-muted)]">
          {days === 1 ? 'día' : 'días'} restantes
        </span>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Ocultar banner"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[color:var(--color-text-faint)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
      >
        <X size={13} strokeWidth={2} />
      </button>
    </section>
  );
}
