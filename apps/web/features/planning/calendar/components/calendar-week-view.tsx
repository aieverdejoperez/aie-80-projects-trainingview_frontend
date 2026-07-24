'use client';

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Card, Icon, SportGlyph, Text } from '@/shared/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarHeader } from './calendar-view';
import { type CalendarDayCell, type CalendarViewProps, getChipStyle } from './calendar-view-props';

export function CalendarWeekView(props: CalendarViewProps) {
  const {
    dateRangeLabel,
    activeTab,
    monthGrid,
    dayDetail,
    dayLoading,
    apiSync,
    periodLabel,
    onPrevPeriod,
    onNextPeriod,
    onChangeTab,
    onSelectDay,
    onCreate,
    onOpenSession,
    onMoveEvent,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;

  // Encontrar la semana actual basada en el día seleccionado o mostrar la primera
  const currentWeek = useMemo(() => {
    return monthGrid.weeks.find((week) => week.some((day) => day.isSelected)) || monthGrid.weeks[0];
  }, [monthGrid.weeks]);

  // Si dayDetail existe, usamos sus stats de semana. Si no, calculamos un fallback simple.
  const weekStats = dayDetail?.weekStats || [
    { icon: 'calendar', label: 'DURACIÓN', value: '0m' },
    { icon: 'route', label: 'DISTANCIA', value: '0 km' },
    { icon: 'line', label: 'SESIONES', value: '0' },
    { icon: 'zap', label: 'CARGA', value: '0 TSS' },
  ];

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollContainerRef.current) {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const nowTopPos = (currentHour + currentMinute / 60) * 80;
      // Centrar el momento actual "Ahora" al entrar en la vista semanal
      scrollContainerRef.current.scrollTop = Math.max(0, nowTopPos - 180);
    }
  }, []);

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar-Week"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      <CalendarHeader
        dateRangeLabel={dateRangeLabel}
        activeTab={activeTab}
        periodLabel={periodLabel}
        onPrevPeriod={onPrevPeriod}
        onNextPeriod={onNextPeriod}
        onChangeTab={onChangeTab}
      />

      {apiSync === 'error' ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
          {t.sync_error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start w-full h-[calc(100vh-140px)]">
          {/* Columna Izquierda: Week Time Grid */}
          <div className="flex flex-col w-full h-full bg-[color:var(--color-surface)] rounded-xl border border-[color:var(--color-card-border)] overflow-hidden shadow-sm">
            {/* Contenedor principal con Scroll */}
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto relative bg-[color:var(--color-surface)]"
            >
              {/* Header Sticky */}
              <div className="sticky top-0 z-30 flex border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-sm">
                <div className="w-14 shrink-0 border-r border-[color:var(--color-border-soft)]" />
                <div className="grid flex-1 grid-cols-7">
                  {currentWeek?.map((cell, i) => (
                    <div
                      key={cell.dateISO}
                      className="flex flex-col items-center justify-center py-4 border-r last:border-r-0 border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]"
                    >
                      <Text
                        tone="faint"
                        className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
                      >
                        {monthGrid.weekdayLabels[i]}
                      </Text>
                      <Text
                        className={cn(
                          'text-lg font-bold mt-1',
                          cell.isToday
                            ? 'text-[color:var(--color-primary)]'
                            : 'text-[color:var(--color-text-strong)]',
                        )}
                      >
                        {cell.dayNumber}
                      </Text>
                    </div>
                  ))}
                </div>
              </div>

              {apiSync === 'loading' ? (
                <div className="px-6 py-24 text-center text-xs text-[color:var(--color-text-muted)] bg-[color:var(--color-surface)] h-full flex items-center justify-center">
                  {t.sync_loading}
                </div>
              ) : (
                <WeekTimeGridBody
                  week={currentWeek}
                  onSelectDay={onSelectDay}
                  onOpenSession={onOpenSession}
                  onMoveEvent={onMoveEvent}
                />
              )}
            </div>
          </div>

          {/* Columna Derecha: Sidebar de Semana */}
          <div className="flex flex-col gap-4 w-full">
            {/* Resumen semana */}
            <Card padding="lg" radius="lg" className="border-[color:var(--color-card-border)]">
              <Text className="text-base font-bold text-[color:var(--color-text-strong)] mb-4">
                Resumen semana
              </Text>
              <div className="grid grid-cols-2 gap-3">
                {weekStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-[color:var(--color-surface-muted)] rounded-lg p-3 flex flex-col gap-1 items-start"
                  >
                    <div className="flex items-center gap-1.5 text-[color:var(--color-text-faint)]">
                      <Icon name={stat.icon} size={14} />
                      <span className="text-3xs uppercase tracking-widest">{stat.label}</span>
                    </div>
                    <Text className="text-lg font-bold text-[color:var(--color-text-strong)]">
                      {stat.value}
                    </Text>
                  </div>
                ))}
              </div>
            </Card>

            {/* Distribución por zonas */}
            <Card padding="lg" radius="lg" className="border-[color:var(--color-card-border)]">
              <Text className="text-base font-bold text-[color:var(--color-text-strong)] mb-4">
                Distribución por zonas
              </Text>
              {dayDetail ? (
                <div className="flex flex-col gap-3">
                  {dayDetail.zones.map((z) => (
                    <div key={z.label} className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold w-4">{z.label}</span>
                        <span className="text-xs text-[color:var(--color-text-faint)]">
                          {Math.round(z.percent)}%
                        </span>
                      </div>
                      <div className="w-full bg-[color:var(--color-surface-muted)] h-1.5 rounded-full overflow-hidden flex">
                        <div
                          className="h-full"
                          style={{
                            width: `${z.percent}%`,
                            backgroundColor: `var(${z.colorVar})`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Text tone="muted" className="text-sm">
                  Selecciona un día para ver sus zonas.
                </Text>
              )}
            </Card>

            {/* Carga semanal (Placeholder para el gráfico) */}
            <Card
              padding="lg"
              radius="lg"
              className="border-[color:var(--color-card-border)] flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <Text className="text-base font-bold text-[color:var(--color-text-strong)]">
                  Carga semanal
                </Text>
                <Text tone="muted" className="text-xs">
                  6 sem
                </Text>
              </div>
              <div className="h-32 flex items-end justify-between px-2 gap-2 mt-2">
                {/* Fake bars for the chart as in the image */}
                {[516, 517, 518, 519, 520, 521].map((weekNum, idx) => {
                  const isCurrent = idx === 5;
                  const heights = ['h-16', 'h-14', 'h-20', 'h-[90%]', 'h-16', 'h-20'];
                  const values = [600, 510, 680, 842, 590, 730];
                  return (
                    <div key={weekNum} className="flex flex-col items-center gap-1 w-full flex-1">
                      <span className="text-3xs text-[color:var(--color-text-muted)]">
                        {values[idx]}
                      </span>
                      <div
                        className={cn(
                          'w-full rounded-t-sm transition-colors',
                          heights[idx],
                          isCurrent ? 'bg-[color:var(--color-primary)]' : 'bg-slate-200',
                        )}
                      />
                      <span className="text-3xs text-[color:var(--color-text-muted)]">
                        {weekNum}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function WeekDayColumn({
  cell,
  hours,
  onSelectDay,
  onOpenSession,
  onMoveEvent,
}: {
  cell: CalendarDayCell;
  hours: number[];
  onSelectDay: (dateISO: string) => void;
  onOpenSession?: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
}) {
  const [isDragOver, setIsDragOver] = useState(false);

  return (
    <div
      className={cn(
        'flex-1 relative border-r last:border-r-0 border-[color:var(--color-border-soft)] transition-colors p-0.5',
        isDragOver &&
          'bg-[color:var(--color-surface-muted)]/80 border-[color:var(--color-primary)] border-dashed border-r-2',
      )}
      onClick={() => onSelectDay(cell.dateISO)}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const eventId = e.dataTransfer.getData('text/plain');
        if (eventId) {
          onMoveEvent?.(eventId, cell.dateISO);
        }
      }}
    >
      {/* Líneas horizontales de las horas para la cuadrícula de fondo */}
      {hours.map((hour) => (
        <div
          key={hour}
          className="h-[80px] w-full border-b border-[color:var(--color-border-soft)]"
        />
      ))}

      {/* Chips de sesión posicionados absolutamente */}
      {cell.chips.map((chip, idx) => {
        const startDate = new Date(chip.startAtUtc);
        const normalizedHour = startDate.getUTCHours();
        const startMin = startDate.getUTCMinutes();
        const top = (normalizedHour + startMin / 60) * 80;
        const height = Math.max(30, (chip.durationMin / 60) * 80); // Min 30px height

        // Simple overlapping prevention for demonstration (could be improved)
        const leftOffset = (idx % 2) * 5;

        const styles = getChipStyle(chip);
        const isSport = chip.sport !== null || !!chip.customIconSvg;

        return (
          <button
            key={chip.eventId}
            className={cn(
              'absolute left-1 right-1 rounded-md p-1.5 flex flex-col items-start overflow-hidden text-left shadow-sm transition-shadow hover:shadow-md focus:outline-none cursor-grab active:cursor-grabbing',
              isSport
                ? ''
                : 'border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]',
            )}
            style={{
              top: `${top}px`,
              height: `${height}px`,
              zIndex: 10 + idx,
              marginLeft: `${leftOffset}px`,
              ...(isSport ? styles.style : {}),
              color:
                isSport && chip.status === 'draft' ? `var(--color-sport-${chip.sport})` : undefined,
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectDay(cell.dateISO);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onOpenSession?.(chip.eventId);
            }}
            draggable={true}
            onDragStart={(e) => {
              e.stopPropagation();
              e.dataTransfer.setData('text/plain', chip.eventId);
              e.dataTransfer.effectAllowed = 'move';
            }}
          >
            <div className="flex items-center gap-1.5 w-full">
              {isSport && (
                <SportGlyph
                  name={chip.sport || undefined}
                  customIconSvg={chip.customIconSvg}
                  size={12}
                  className={cn('shrink-0', styles.iconClassName)}
                  style={styles.iconStyle}
                />
              )}
              <span
                className={cn(
                  'text-2xs font-semibold leading-tight truncate',
                  isSport ? styles.titleClassName : '',
                )}
                style={isSport ? styles.titleStyle : undefined}
              >
                {chip.title || (isSport ? chip.sport : 'Evento')}
              </span>
            </div>
            {height >= 40 && (
              <span
                className={cn(
                  'text-2xs leading-tight truncate mt-0.5',
                  isSport ? styles.labelClassName : 'text-[color:var(--color-text-faint)]',
                )}
                style={isSport ? styles.labelStyle : undefined}
              >
                {chip.primaryLabel}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function WeekTimeGridBody({
  week,
  onSelectDay,
  onOpenSession,
  onMoveEvent,
}: {
  week?: CalendarDayCell[];
  onSelectDay: (dateISO: string) => void;
  onOpenSession?: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
}) {
  const hours = Array.from({ length: 24 }, (_, i) => i); // 00:00 to 23:00

  // Calculate current time position for the "Ahora" line
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  // Show "Ahora" line if we're within 00:00 and 23:00 (always true)
  const showNowLine = true;
  const nowTopPos = (currentHour + currentMinute / 60) * 80; // 80px per hour

  return (
    <div className="relative flex min-h-[calc(24*80px)] w-full">
      {/* Columna de horas */}
      <div className="w-14 shrink-0 border-r border-[color:var(--color-border-soft)] relative z-10 bg-[color:var(--color-surface)]">
        {hours.map((hour) => (
          <div
            key={hour}
            className="h-[80px] w-full border-b border-[color:var(--color-border-soft)] relative"
          >
            <span className="absolute -top-2.5 left-0 w-full text-center text-2xs font-medium text-[color:var(--color-text-muted)]">
              {String(hour).padStart(2, '0')}:00
            </span>
          </div>
        ))}
        {showNowLine && (
          <div
            className="absolute left-0 w-full flex items-center justify-center pointer-events-none"
            style={{ top: `${nowTopPos}px`, transform: 'translateY(-50%)' }}
          >
            <span className="bg-[color:var(--color-primary)] text-black text-2xs font-bold px-1 rounded-sm shadow-sm">
              {'Ahora'}
            </span>
          </div>
        )}
      </div>

      {/* Grid de días */}
      <div className="flex flex-1 relative">
        {/* Línea horizontal de "Ahora" */}
        {showNowLine && (
          <div
            className="absolute left-0 right-0 h-px bg-[color:var(--color-primary)] z-20 pointer-events-none"
            style={{ top: `${nowTopPos}px` }}
          />
        )}

        {week?.map((cell, dayIdx) => (
          <WeekDayColumn
            key={cell.dateISO}
            cell={cell}
            hours={hours}
            onSelectDay={onSelectDay}
            onOpenSession={onOpenSession}
            onMoveEvent={onMoveEvent}
          />
        ))}
      </div>
    </div>
  );
}
