'use client';
import { Text } from '@/shared/ui';
import type { CalendarViewProps } from './calendar-view-props';

import { DayCell } from './calendar-day-cell';

export function MonthGrid({
  grid,
  dayDetail,
  onSelectDay,
  onExpandDay,
  onCreate,
  onOpenSession,
  onMoveEvent,
  onSelectActivity,
}: {
  grid: CalendarViewProps['monthGrid'];
  dayDetail: CalendarViewProps['dayDetail'];
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  return (
    <div className="flex flex-col w-full gap-4">
      {/* Cabecera de días (L M X J V S D) */}
      <div className="grid grid-cols-7 gap-4 mb-2">
        {grid.weekdayLabels.map((label, i) => (
          <Text
            key={`${label}-${i}`}
            tone="faint"
            className="text-center text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
          >
            {label}
          </Text>
        ))}
      </div>

      {/* Grid de días (6 semanas) */}
      <div className="grid grid-cols-7 gap-4">
        {grid.weeks.flatMap((week) =>
          week.map((cell) => (
            <DayCell
              key={cell.dateISO}
              cell={cell}
              dayDetail={dayDetail}
              onSelectDay={onSelectDay}
              onExpandDay={onExpandDay}
              onCreate={onCreate}
              onOpenSession={onOpenSession}
              onMoveEvent={onMoveEvent}
              onSelectActivity={onSelectActivity}
            />
          )),
        )}
      </div>
    </div>
  );
}
