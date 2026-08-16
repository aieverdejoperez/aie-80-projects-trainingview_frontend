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
      <div className="grid grid-cols-[6px_repeat(7,minmax(0,1fr))] gap-4 mb-2 items-center">
        <div /> {/* Hueco para la barra de ciclo */}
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
      <div className="grid grid-cols-[6px_repeat(7,minmax(0,1fr))] gap-4">
        {grid.weeks.flatMap((week, weekIndex) => {
          const cells: ReactNode[] = [];

          // Indicador de ciclo (macrociclo/microciclo)
          cells.push(
            <div
              key={`cycle-indicator-${weekIndex}`}
              className="flex flex-col h-full items-center justify-center"
            >
              {week.cycleInfo ? (
                <div
                  className="w-full h-full rounded-full shadow-sm"
                  style={{ backgroundColor: week.cycleInfo.macroColor }}
                  title={`${week.cycleInfo.macroName || 'Macrociclo'}${
                    week.cycleInfo.microName ? ` · ${week.cycleInfo.microName}` : ''
                  }`}
                />
              ) : null}
            </div>,
          );

          cells.push(
            ...week.days.map((cell) => (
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
            )),
          );

          const hasSelected = week.days.some((cell) => cell.isSelected);
          if (hasSelected && renderInlineDetail) {
            cells.push(
              <div key={`inline-detail-${weekIndex}`} className="col-start-2 col-span-7 my-2">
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
