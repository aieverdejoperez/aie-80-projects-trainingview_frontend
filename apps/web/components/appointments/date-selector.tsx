'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface DateSelectorProps {
  className?: string;
}

export function DateSelector({ className }: DateSelectorProps) {
  // Mock days based on the image: Feb 3 to Feb 16
  const days = [
    { day: 3, weekday: 'MON', active: false },
    { day: 4, weekday: 'TUE', active: true },
    { day: 5, weekday: 'WED', active: false },
    { day: 6, weekday: 'THU', active: false },
    { day: 7, weekday: 'FRI', active: false },
    { day: 8, weekday: 'SAT', active: false },
    { day: 9, weekday: 'SUN', active: false },
    { day: 10, weekday: 'MON', active: false },
    { day: 11, weekday: 'TUE', active: false },
    { day: 12, weekday: 'WED', active: false },
    { day: 13, weekday: 'THU', active: false },
    { day: 14, weekday: 'FRI', active: false },
    { day: 15, weekday: 'SAT', active: false },
    { day: 16, weekday: 'SUN', active: false },
  ];

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Button
        variant="ghost"
        size="icon"
        className="h-10 w-10 shrink-0 rounded-[var(--radius-lg)] border border-[color:var(--color-border)]"
      >
        <ChevronLeft className="h-4 w-4 text-[color:var(--color-text-dim)]" />
      </Button>

      <div className="flex flex-1 items-center gap-2 overflow-x-auto no-scrollbar">
        {/* We place the month label absolutely or relatively. In the image, "FEBRUARY" is above the first day. */}
        <div className="flex relative mt-5">
          <span className="absolute -top-5 left-2 text-[10px] font-bold text-[color:var(--color-text-dim)] uppercase tracking-wider">
            February
          </span>
          {days.map((d, i) => (
            <button
              type="button"
              key={d.day}
              className={cn(
                'flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[var(--radius-md)] border transition-colors',
                d.active
                  ? 'border-[color:var(--color-primary-a30)] bg-[color:var(--color-surface-hover)] shadow-sm'
                  : 'border-transparent hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-hover)]',
              )}
            >
              <span
                className={cn(
                  'text-sm font-semibold',
                  d.active ? 'text-[color:var(--color-primary)]' : 'text-[color:var(--color-text)]',
                )}
              >
                {d.day}
              </span>
              <span
                className={cn(
                  'text-[10px] uppercase',
                  d.active
                    ? 'text-[color:var(--color-primary-a70)]'
                    : 'text-[color:var(--color-text-dim)]',
                )}
              >
                {d.weekday}
              </span>
            </button>
          ))}
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="h-10 w-10 shrink-0 rounded-[var(--radius-lg)] border border-[color:var(--color-border)]"
      >
        <ChevronRight className="h-4 w-4 text-[color:var(--color-text-dim)]" />
      </Button>
    </div>
  );
}
