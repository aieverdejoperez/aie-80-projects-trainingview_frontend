'use client';
import { Text } from '@/shared/ui';
import type { ReactNode } from 'react';
import type { ProgrammingViewProps } from './programming-view-props';

import { DayCell } from './programming-day-cell';

export function MonthGrid({
  grid,
  dayDetail,
  onSelectDay,
  onExpandDay,
  onCreate,
  onCreateFromTemplate,
  onOpenSession,
  onMoveEvent,
  onSelectActivity,
  renderInlineDetail,
}: {
  grid: ProgrammingViewProps['monthGrid'];
  dayDetail: ProgrammingViewProps['dayDetail'];
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string) => void;
  renderInlineDetail?: () => ReactNode;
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
        {grid.weeks.flatMap((week, weekIndex) => {
          const cells: ReactNode[] = week.map((cell) => (
            <DayCell
              key={cell.dateISO}
              cell={cell}
              dayDetail={dayDetail}
              onSelectDay={onSelectDay}
              onExpandDay={onExpandDay}
              onCreate={onCreate}
              onCreateFromTemplate={onCreateFromTemplate}
              onOpenSession={onOpenSession}
              onMoveEvent={onMoveEvent}
              onSelectActivity={onSelectActivity}
            />
          ));

          const hasSelected = week.some((cell) => cell.isSelected);
          if (hasSelected && renderInlineDetail) {
            cells.push(
              <div key={`inline-detail-${weekIndex}`} className="col-span-7 my-2">
                {renderInlineDetail()}
              </div>,
            );
          }

          return cells;
        })}
      </div>
    </div>
  );
}
