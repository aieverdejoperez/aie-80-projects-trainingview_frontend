'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils/cn';
import { useState } from 'react';

export type AppointmentColor = 'orange' | 'red' | 'blue' | 'green' | 'purple' | 'gray';

interface AppointmentCardProps {
  title: string;
  description?: string;
  room: string;
  capacity: string;
  color: AppointmentColor;
  className?: string;
  isPast?: boolean;
}

const colorStyles: Record<
  AppointmentColor,
  { bg: string; text: string; border: string; hover: string }
> = {
  orange: {
    bg: 'bg-orange-50 dark:bg-orange-950/30',
    text: 'text-orange-600 dark:text-orange-400',
    border: 'border-orange-200 dark:border-orange-900',
    hover: 'hover:bg-orange-100 dark:hover:bg-orange-900/50',
  },
  red: {
    bg: 'bg-red-50 dark:bg-red-950/30',
    text: 'text-red-600 dark:text-red-400',
    border: 'border-red-200 dark:border-red-900',
    hover: 'hover:bg-red-100 dark:hover:bg-red-900/50',
  },
  blue: {
    bg: 'bg-sky-50 dark:bg-sky-950/30',
    text: 'text-sky-600 dark:text-sky-400',
    border: 'border-sky-200 dark:border-sky-900',
    hover: 'hover:bg-sky-100 dark:hover:bg-sky-900/50',
  },
  green: {
    bg: 'bg-green-50 dark:bg-green-950/30',
    text: 'text-green-600 dark:text-green-400',
    border: 'border-green-200 dark:border-green-900',
    hover: 'hover:bg-green-100 dark:hover:bg-green-900/50',
  },
  purple: {
    bg: 'bg-indigo-50 dark:bg-indigo-950/30',
    text: 'text-indigo-600 dark:text-indigo-400',
    border: 'border-indigo-200 dark:border-indigo-900',
    hover: 'hover:bg-indigo-100 dark:hover:bg-indigo-900/50',
  },
  gray: {
    bg: 'bg-slate-50 dark:bg-slate-900/30',
    text: 'text-slate-600 dark:text-slate-400',
    border: 'border-slate-200 dark:border-slate-800',
    hover: 'hover:bg-slate-100 dark:hover:bg-slate-800/50',
  },
};

export function AppointmentCard({
  title,
  description,
  room,
  capacity,
  color,
  className,
  isPast,
}: AppointmentCardProps) {
  const [open, setOpen] = useState(false);
  const styles = colorStyles[color];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div
          className={cn(
            'flex h-full w-full flex-col justify-between rounded-[var(--radius-md)] p-3 text-left transition-colors cursor-pointer',
            styles.bg,
            styles.hover,
            isPast && 'opacity-60 grayscale-[0.5]',
            className,
          )}
        >
          <div>
            <h4 className={cn('text-sm font-semibold mb-1', styles.text)}>{title}</h4>
            {description && (
              <p className="line-clamp-2 text-xs text-[color:var(--color-text)] leading-relaxed">
                {description}
              </p>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-[color:var(--color-text-dim)]">
            <span>{room}</span>
            <span>{capacity}</span>
          </div>
        </div>
      </PopoverTrigger>
      <PopoverContent
        className={cn('w-80 shadow-xl p-4', styles.bg)}
        align="start"
        side="right"
        sideOffset={10}
      >
        <h4 className={cn('text-base font-semibold mb-2', styles.text)}>{title}</h4>
        {description && (
          <p className="text-sm text-[color:var(--color-text)] mb-4">{description}</p>
        )}
        <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-[color:var(--color-text-dim)] border-t border-[color:var(--color-border)] pt-3">
          <span>{room}</span>
          <span>{capacity}</span>
        </div>
      </PopoverContent>
    </Popover>
  );
}
