'use client';

import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isAfter,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils/cn';

export interface CalendarProps {
  selected?: Date;
  onSelect?: (date: Date) => void;
  disabled?: (date: Date) => boolean;
  className?: string;
}

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

export function Calendar({ selected, onSelect, disabled, className }: CalendarProps) {
  const [viewDate, setViewDate] = useState<Date>(selected ?? new Date());

  const grid = useMemo(() => buildGrid(viewDate), [viewDate]);

  return (
    <div
      role="application"
      aria-label="Calendario"
      className={cn('w-[280px] select-none p-2', className)}
    >
      <header className="flex items-center justify-between px-1 pb-2">
        <button
          type="button"
          aria-label="Mes anterior"
          onClick={() => setViewDate((d) => subMonths(d, 1))}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-[13px] font-semibold capitalize text-[color:var(--color-text-strong)]">
          {format(viewDate, 'MMMM yyyy', { locale: es })}
        </span>
        <button
          type="button"
          aria-label="Mes siguiente"
          onClick={() => setViewDate((d) => addMonths(d, 1))}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </header>

      <div className="grid grid-cols-7 gap-1 px-1 pb-1">
        {WEEKDAY_LABELS.map((d) => (
          <span
            key={d}
            className="text-center text-[10px] font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]"
          >
            {d}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 px-1">
        {grid.map((day) => {
          const inMonth = isSameMonth(day, viewDate);
          const isSelected = selected ? isSameDay(day, selected) : false;
          const isToday = isSameDay(day, new Date());
          const isDisabled = disabled?.(day) ?? false;
          return (
            <button
              key={day.toISOString()}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelect?.(day)}
              aria-label={format(day, "d 'de' MMMM yyyy", { locale: es })}
              aria-pressed={isSelected || undefined}
              className={cn(
                'relative inline-flex h-8 w-8 items-center justify-center rounded-md text-[12px] transition',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                inMonth
                  ? 'text-[color:var(--color-text)]'
                  : 'text-[color:var(--color-text-faint)]',
                !isSelected && !isDisabled && 'hover:bg-[color:var(--color-surface-muted)]',
                isSelected &&
                  'bg-[color:var(--color-primary)] text-white hover:bg-[color:var(--color-primary-deep)]',
                isToday &&
                  !isSelected &&
                  'ring-1 ring-inset ring-[color:var(--color-primary)]',
                isDisabled && 'cursor-not-allowed opacity-40',
              )}
            >
              {format(day, 'd')}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function buildGrid(viewDate: Date): Date[] {
  const monthStart = startOfMonth(viewDate);
  const monthEnd = endOfMonth(viewDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const cells: Date[] = [];
  let cur = gridStart;
  while (!isAfter(cur, gridEnd)) {
    cells.push(cur);
    cur = addDays(cur, 1);
  }
  // ensure 6 rows for stable height
  while (cells.length < 42) {
    cells.push(addDays(cells[cells.length - 1] ?? gridStart, 1));
  }
  return cells.slice(0, 42);
}

