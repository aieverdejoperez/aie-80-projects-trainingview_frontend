'use client';
import { cn } from '@/lib/utils/cn';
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
  selectedActivityId,
  activeView = 'month',
}: {
  grid: ProgrammingViewProps['monthGrid'];
  dayDetail: ProgrammingViewProps['dayDetail'];
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string | null) => void;
  renderInlineDetail?: () => ReactNode;
  selectedActivityId?: string | null;
  activeView?: 'month' | 'week' | 'schedule';
}) {
  const isWeek = activeView === 'week';

  const weeksToRender = isWeek
    ? [
        grid.weeks.find((w) => w.days.some((d) => d.isSelected)) ||
        grid.weeks.find((w) => w.days.some((d) => d.isToday)) ||
        grid.weeks[0],
      ].filter((w): w is (typeof grid.weeks)[number] => Boolean(w))
    : grid.weeks;

  return (
    <div className="flex flex-col w-full gap-4">
      {/* Cabecera de días (L M X J V S D) */}
      <div className="grid grid-cols-[14px_repeat(7,minmax(0,1fr))] gap-4 mb-2 items-center">
        <div /> {/* Hueco para la barra de macro/mesociclo */}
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

      {/* Grid de días (6 semanas en mes, 1 semana en semana) */}
      <div className="grid grid-cols-[14px_repeat(7,minmax(0,1fr))] gap-4">
        {weeksToRender.flatMap((week, weekIndex) => {
          const cells: ReactNode[] = [];

          // Indicador de Macrociclo
          if (week.macro) {
            cells.push(
              <div
                key={`macro-indicator-${weekIndex}`}
                style={{
                  gridColumn: 1,
                  gridRow: `${weekIndex + 1} / span ${isWeek ? 1 : week.macro.span}`,
                  backgroundColor: week.macro.color,
                }}
                className="w-[6px] h-full rounded-full shadow-sm justify-self-start"
                title={`Macrociclo: ${week.macro.name}`}
              />,
            );
          }

          // Indicador de Mesociclo
          if (week.meso) {
            cells.push(
              <div
                key={`meso-indicator-${weekIndex}`}
                style={{
                  gridColumn: 1,
                  gridRow: `${weekIndex + 1} / span ${isWeek ? 1 : week.meso.span}`,
                  backgroundColor: week.meso.color,
                }}
                className="w-[5px] h-full rounded-full shadow-sm opacity-70 justify-self-end"
                title={`Mesociclo: ${week.meso.name}${week.microName ? ` · Microciclo: ${week.microName}` : ''}`}
              />,
            );
          }

          cells.push(
            ...week.days.map((cell, dayIndex) => (
              <div
                key={cell.dateISO}
                style={{ gridColumn: dayIndex + 2 }} // Columnas 2 a 8 (1 es para los ciclos)
                className={cn('min-w-0 h-full flex flex-col', isWeek && 'min-h-[560px]')}
              >
                <DayCell
                  cell={cell}
                  dayDetail={dayDetail}
                  onSelectDay={onSelectDay}
                  onExpandDay={onExpandDay}
                  onCreate={onCreate}
                  onCreateFromTemplate={onCreateFromTemplate}
                  onOpenSession={onOpenSession}
                  onMoveEvent={onMoveEvent}
                  onSelectActivity={onSelectActivity}
                  selectedActivityId={selectedActivityId}
                />
              </div>
            )),
          );

          const hasSelected = week.days.some((cell) => cell.isSelected);
          if (hasSelected && renderInlineDetail) {
            cells.push(
              <div key={`inline-detail-${weekIndex}`} className="col-start-3 col-span-7 my-2">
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

export { MonthGrid as ProgrammingGrid };
