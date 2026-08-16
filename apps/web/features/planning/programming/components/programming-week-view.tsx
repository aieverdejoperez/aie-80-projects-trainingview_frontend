'use client';

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { defaultSportColor } from '@/shared/sports-catalog';
import { AutoSkeleton, Card, Icon, SportGlyph, Text, tabPanelProps } from '@/shared/ui';
import { Minus, Plus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ProgrammingHeader } from './programming-header';
import type {
  ProgrammingDayCell,
  ProgrammingDayChip,
  ProgrammingViewProps,
} from './programming-view-props';

export function ProgrammingWeekView(props: ProgrammingViewProps) {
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
    onFilterChange,
    onSelectDay,
    onCreate,
    onCreateFromTemplate,
    onOpenSession,
    onMoveEvent,
    onResizeEvent,
    sikuSlot,
    librarySlot,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const [sidebarTab, setSidebarTab] = useState<'resumen' | 'siku' | 'biblioteca'>('resumen');
  const showSidebar = true;
  const [hourHeight, setHourHeight] = useState<number>(34); // Default 34px = 24h fit on screen (816px)

  // Encontrar la semana actual basada en el día seleccionado, o el día de hoy, o mostrar la primera
  const currentWeek = useMemo(() => {
    return (
      monthGrid.weeks.find((week) => week.days.some((day) => day.isSelected)) ||
      monthGrid.weeks.find((week) => week.days.some((day) => day.isToday)) ||
      monthGrid.weeks[0]
    );
  }, [monthGrid.weeks]);

  const [editableStats, setEditableStats] = useState<Record<string, string>>({});
  const [editingStatLabel, setEditingStatLabel] = useState<string | null>(null);

  const handleStatChange = (label: string, newVal: string) => {
    setEditableStats((prev) => ({ ...prev, [label]: newVal }));
  };

  // Si dayDetail existe, usamos sus stats de semana. Si no, calculamos un fallback simple.
  const weekStats = dayDetail?.weekStats || [
    { icon: 'programming', label: 'DURACIÓN', value: '0m' },
    { icon: 'route', label: 'DISTANCIA', value: '0 km' },
    { icon: 'line', label: 'SESIONES', value: '0' },
    { icon: 'zap', label: 'CARGA', value: '0 TSS' },
  ];

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingScrollRef = useRef(false);
  const dragStartYRef = useRef(0);
  const initialScrollTopRef = useRef(0);

  const handleGridPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Solo arrastrar scroll si se hace clic sobre el fondo (no sobre botones, inputs o chips)
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('[draggable="true"]') ||
      target.closest('.cursor-ns-resize')
    ) {
      return;
    }

    isDraggingScrollRef.current = true;
    dragStartYRef.current = e.clientY;
    if (scrollContainerRef.current) {
      initialScrollTopRef.current = scrollContainerRef.current.scrollTop;
      scrollContainerRef.current.style.cursor = 'grabbing';
      scrollContainerRef.current.style.userSelect = 'none';
    }
  };

  const handleGridPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingScrollRef.current || !scrollContainerRef.current) return;
    const deltaY = e.clientY - dragStartYRef.current;
    scrollContainerRef.current.scrollTop = initialScrollTopRef.current - deltaY;
  };

  const handleGridPointerUp = () => {
    if (isDraggingScrollRef.current && scrollContainerRef.current) {
      isDraggingScrollRef.current = false;
      scrollContainerRef.current.style.cursor = '';
      scrollContainerRef.current.style.userSelect = '';
    }
  };

  useEffect(() => {
    if (scrollContainerRef.current) {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const nowTopPos = (currentHour + currentMinute / 60) * hourHeight;
      // Centrar el momento actual "Ahora" al entrar en la vista semanal
      scrollContainerRef.current.scrollTop = Math.max(0, nowTopPos - 100);
    }
  }, [hourHeight]);

  return (
    <div
      data-page-id="PAGE-R011.C001-Programming-Week"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      <ProgrammingHeader
        dateRangeLabel={dateRangeLabel}
        activeTab={activeTab}
        periodLabel={periodLabel}
        onPrevPeriod={onPrevPeriod}
        onNextPeriod={onNextPeriod}
        onChangeTab={onChangeTab}
        onFilterChange={onFilterChange}
        rightExtra={
          <div className="flex items-center gap-2">
            {/* Controles de Zoom (+ / - circular) */}
            <div className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setHourHeight((prev) => Math.max(24, prev - 4))}
                title="Reducir horas (Ver 24h)"
                className="inline-flex size-7 items-center justify-center rounded-full text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] transition-colors focus:outline-none"
              >
                <Minus size={14} strokeWidth={1.75} />
              </button>
              <span className="text-3xs font-black text-[color:var(--color-text-faint)] px-1 min-w-[36px] text-center select-none">
                {Math.round((hourHeight / 34) * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setHourHeight((prev) => Math.min(64, prev + 4))}
                title="Ampliar horas"
                className="inline-flex size-7 items-center justify-center rounded-full text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] transition-colors focus:outline-none"
              >
                <Plus size={14} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        }
      />

      {/* El panel de la pestaña «Semana». La barra de `ProgrammingHeader` declara
          `aria-controls="programming-panel-week"`; ese id tiene que existir aquí, porque las
          pestañas cambian de ruta y cada vista pinta su propio panel. */}
      <div {...tabPanelProps('programming', activeTab)} className="flex flex-col gap-6">
        {apiSync === 'error' ? (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
            {t.sync_error}
          </div>
        ) : apiSync === 'loading' ? (
          <AutoSkeleton variant="calendar" />
        ) : (
          <div className="flex flex-col h-auto gap-3">
            <div
              className={cn(
                'grid items-start w-full',
                showSidebar ? 'grid-cols-1 lg:grid-cols-[1fr_380px] gap-5' : 'grid-cols-1 gap-0',
              )}
            >
              {/* Columna Izquierda: Week Time Grid */}
              <div className="flex flex-col w-full h-[calc(100vh-180px)] bg-[color:var(--color-surface)] rounded-xl border border-[color:var(--color-card-border)] overflow-hidden shadow-sm">
                {/* Contenedor principal con Scroll */}
                <div
                  ref={scrollContainerRef}
                  onPointerDown={handleGridPointerDown}
                  onPointerMove={handleGridPointerMove}
                  onPointerUp={handleGridPointerUp}
                  onPointerCancel={handleGridPointerUp}
                  className="overflow-y-auto relative bg-[color:var(--color-surface)] touch-pan-y cursor-grab active:cursor-grabbing"
                >
                  {/* Header Sticky */}
                  <div className="sticky top-0 z-30 flex border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-sm">
                    <div className="w-12 shrink-0 border-r border-[color:var(--color-border-soft)]" />
                    <div className="grid flex-1 grid-cols-7">
                      {currentWeek?.days.map((cell, i) => (
                        <div
                          key={cell.dateISO}
                          className="flex flex-col items-center justify-center py-2 border-r last:border-r-0 border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] cursor-pointer"
                          onClick={() => onSelectDay(cell.dateISO)}
                        >
                          <Text
                            tone="faint"
                            className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
                          >
                            {monthGrid.weekdayLabels[i]}
                          </Text>
                          <span
                            className={cn(
                              'text-lg font-black mt-0.5 size-8 inline-flex items-center justify-center rounded-full transition-colors',
                              cell.isToday
                                ? 'bg-[color:var(--color-primary)] text-black font-black'
                                : cell.isSelected
                                  ? 'text-[color:var(--color-text-strong)] font-black'
                                  : 'text-[color:var(--color-text-faint)] font-bold',
                            )}
                          >
                            {cell.dayNumber}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <WeekTimeGridBody
                    week={currentWeek?.days}
                    hourHeight={hourHeight}
                    onSelectDay={onSelectDay}
                    onOpenSession={onOpenSession}
                    onCreateFromTemplate={onCreateFromTemplate}
                    onMoveEvent={onMoveEvent}
                    onResizeEvent={onResizeEvent}
                  />
                </div>
              </div>

              {/* Columna Derecha: Sidebar de Semana.
                DEBAJO DE 1024 px ESTO NO ES UNA COLUMNA, ES UNA BANDA.
                La rejilla de arriba sólo abre el carril lateral en `lg`, así que entre 768 y
                1024 los tres widgets caían debajo de la semana a ANCHO COMPLETO: a 820 px
                «Resumen semana» repartía 788 px entre dos cajas de 390 para enseñar «0m» y
                «0 km». Un resumen no gana nada estirándose. Apilados de dos en dos miden lo
                que medirían en el carril y además ocupan la mitad de alto. */}
              <div
                className={cn(
                  'flex-col gap-4 w-full sticky top-6 self-start',
                  showSidebar ? 'flex' : 'hidden',
                )}
                style={{ maxHeight: 'calc(100vh - 3rem)' }}
              >
                {/* TABS del Sidebar */}
                <div className="flex w-full rounded-lg bg-[color:var(--color-surface-muted)] p-1 text-xs font-bold text-[color:var(--color-text-soft)]">
                  <button
                    type="button"
                    onClick={() => setSidebarTab('resumen')}
                    className={cn(
                      'flex-1 rounded-md px-3 py-1.5 text-center transition-colors',
                      sidebarTab === 'resumen'
                        ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                        : 'hover:text-[color:var(--color-text-strong)]',
                    )}
                  >
                    Resumen
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('siku')}
                    className={cn(
                      'flex-1 rounded-md px-3 py-1.5 text-center transition-colors',
                      sidebarTab === 'siku'
                        ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                        : 'hover:text-[color:var(--color-text-strong)]',
                    )}
                  >
                    SIKU
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('biblioteca')}
                    className={cn(
                      'flex-1 rounded-md px-3 py-1.5 text-center transition-colors',
                      sidebarTab === 'biblioteca'
                        ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-sm'
                        : 'hover:text-[color:var(--color-text-strong)]',
                    )}
                  >
                    Biblioteca
                  </button>
                </div>

                {/* CONTENIDO del Sidebar */}
                <div className="flex flex-col gap-4 w-full flex-1 min-h-0 overflow-y-auto pb-6">
                  {sidebarTab === 'resumen' && (
                    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                      {/* Resumen semana */}
                      <Card
                        padding="lg"
                        radius="lg"
                        className="border-[color:var(--color-card-border)]"
                      >
                        <Text className="text-base font-bold text-[color:var(--color-text-strong)] mb-4">
                          Resumen semana
                        </Text>
                        {/* ESTO NO ES UNA BANDA DE KPI, AUNQUE LO PAREZCA — y por eso no usa
                        `KpiStrip` como el resto de las cifras de la app.
                        Cada baldosa es un CAMPO EDITABLE: se pulsa y se convierte en una
                        caja de texto (`editingStatLabel`). `KpiStrip` pinta datos de vistazo,
                        sin estado ni foco, así que meter esto ahí borraría la edición. Y el
                        carril mide 340 px y una banda de cuatro celdas pide 592.
                        Si algún día se retira la edición, esto pasa a `KpiStrip`. */}
                        <div className="grid grid-cols-2 gap-3">
                          {weekStats.map((stat) => {
                            const currentVal = editableStats[stat.label] ?? stat.value;
                            const isEditing = editingStatLabel === stat.label;

                            return (
                              <div
                                key={stat.label}
                                onClick={() => setEditingStatLabel(stat.label)}
                                className="bg-[color:var(--color-surface-muted)] hover:bg-[color:var(--color-surface-muted)]/80 rounded-lg p-3 flex flex-col gap-1 items-start cursor-pointer transition relative group"
                              >
                                <div className="flex items-center justify-between w-full text-[color:var(--color-text-faint)]">
                                  <div className="flex items-center gap-1.5">
                                    <Icon name={stat.icon} size={14} />
                                    <span className="text-3xs uppercase tracking-widest font-bold">
                                      {stat.label}
                                    </span>
                                  </div>
                                  <Icon
                                    name="pencil"
                                    size={10}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                                  />
                                </div>

                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={currentVal}
                                    onChange={(e) => handleStatChange(stat.label, e.target.value)}
                                    onBlur={() => setEditingStatLabel(null)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') setEditingStatLabel(null);
                                    }}
                                    className="w-full bg-[color:var(--color-surface)] text-xs font-bold text-[color:var(--color-text-strong)] px-1.5 py-0.5 rounded border border-[color:var(--color-primary)] outline-none"
                                  />
                                ) : (
                                  <Text className="text-lg font-bold text-[color:var(--color-text-strong)]">
                                    {currentVal}
                                  </Text>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </Card>

                      {/* Distribución por zonas */}
                      <Card
                        padding="lg"
                        radius="lg"
                        className="border-[color:var(--color-card-border)]"
                      >
                        <Text className="text-base font-bold text-[color:var(--color-text-strong)] mb-4">
                          Distribución por zonas
                        </Text>
                        {/* Distribución por zonas estática */}
                        <div className="flex flex-col gap-3">
                          {[
                            { label: 'Z1', percent: 0, colorVar: '--color-zone-1' },
                            { label: 'Z2', percent: 0, colorVar: '--color-zone-2' },
                            { label: 'Z3', percent: 0, colorVar: '--color-zone-3' },
                            { label: 'Z4', percent: 0, colorVar: '--color-zone-4' },
                            { label: 'Z5', percent: 0, colorVar: '--color-zone-5' },
                          ].map((z) => (
                            <div key={z.label} className="flex flex-col gap-1.5">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold w-4">{z.label}</span>
                                <span className="text-xs text-[color:var(--color-text-faint)]">
                                  {z.percent}%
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
                      </Card>

                      {/* Carga semanal estática */}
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
                            const heights = ['h-16', 'h-14', 'h-14', 'h-14', 'h-[90%]', 'h-14'];
                            const values = [600, 516, 510, 517, 680, 518]; // Usamos los valores exactos que pidieron (solo los primeros 6 para que quepan en las 6 barras)
                            return (
                              <div
                                key={weekNum}
                                className="flex flex-col items-center gap-1 w-full flex-1"
                              >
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
                  )}
                  {sidebarTab === 'siku' && (
                    <div className="flex flex-col h-full bg-[color:var(--color-surface)] rounded-2xl shadow-sm border border-[color:var(--color-border-soft)]">
                      {sikuSlot}
                    </div>
                  )}
                  {sidebarTab === 'biblioteca' && (
                    <div className="flex flex-col h-full bg-[color:var(--color-surface)] rounded-2xl shadow-sm border border-[color:var(--color-border-soft)]">
                      {librarySlot}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function WeekDayColumn({
  cell,
  hours,
  hourHeight,
  onSelectDay,
  onOpenSession,
  onCreateFromTemplate,
  onMoveEvent,
  onResizeEvent,
}: {
  cell: ProgrammingDayCell;
  hours: number[];
  hourHeight: number;
  onSelectDay: (dateISO: string) => void;
  onOpenSession?: (sessionId: string) => void;
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string, targetTimeUtc?: string) => void;
  onResizeEvent?: (eventId: string, startAtUtc: string, durationMin: number) => void;
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [dragTarget, setDragTarget] = useState<{
    topPos: number;
    timeLabel: string;
  } | null>(null);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    const totalMinutes = Math.max(
      0,
      Math.min(23 * 60 + 45, Math.floor((offsetY / hourHeight) * 60)),
    );
    const snappedMinutes = Math.round(totalMinutes / 15) * 15;
    const hoursVal = Math.floor(snappedMinutes / 60);
    const minsVal = snappedMinutes % 60;
    const timeLabel = `${String(hoursVal).padStart(2, '0')}:${String(minsVal).padStart(2, '0')}`;
    const topPos = (snappedMinutes / 60) * hourHeight;
    setDragTarget({ topPos, timeLabel });
  };

  return (
    <div
      className={cn(
        'flex-1 relative border-r last:border-r-0 border-[color:var(--color-border-soft)] transition-colors p-0.5',
        cell.isToday
          ? 'bg-[color:var(--color-primary)]/[0.03]'
          : 'hover:bg-[color:var(--color-surface-muted)]/30',
        isDragOver &&
          'bg-[color:var(--color-surface-muted)]/80 border-[color:var(--color-primary)] border-dashed border-r-2',
      )}
      onClick={() => onSelectDay(cell.dateISO)}
      onDragOver={handleDragOver}
      onDragEnter={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => {
        setIsDragOver(false);
        setDragTarget(null);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        setDragTarget(null);

        try {
          const jsonStr = e.dataTransfer.getData('application/json');
          if (jsonStr) {
            const data = JSON.parse(jsonStr);
            if (data.type === 'library-item' && data.item) {
              onCreateFromTemplate?.(data.item.id, cell.dateISO);
              return;
            }
          }
        } catch (err) {
          // ignore
        }

        const eventId = e.dataTransfer.getData('text/plain');
        if (eventId) {
          const rect = e.currentTarget.getBoundingClientRect();
          const offsetY = e.clientY - rect.top;
          const totalMinutes = Math.max(
            0,
            Math.min(23 * 60 + 45, Math.floor((offsetY / hourHeight) * 60)),
          );
          const snappedMinutes = Math.round(totalMinutes / 15) * 15;
          const hoursVal = Math.floor(snappedMinutes / 60);
          const minsVal = snappedMinutes % 60;
          const timeString = `${String(hoursVal).padStart(2, '0')}:${String(minsVal).padStart(2, '0')}:00Z`;
          onMoveEvent?.(eventId, cell.dateISO, timeString);
        }
      }}
    >
      {/* Indicador de línea de hora mientras se arrastra una sesión sobre este día */}
      {isDragOver && dragTarget && (
        <div
          className="absolute left-0 right-0 z-30 pointer-events-none flex items-center"
          style={{
            top: `${dragTarget.topPos}px`,
            transform: 'translateY(-50%)',
          }}
        >
          <div className="h-[2px] w-full bg-[color:var(--color-primary)] shadow-[0_0_10px_rgba(202,255,0,0.9)]" />
          <span className="absolute right-1 bg-[color:var(--color-primary)] text-black text-3xs font-black px-1.5 py-0.5 rounded shadow-md select-none tracking-tight">
            {dragTarget.timeLabel}
          </span>
        </div>
      )}

      {/* Líneas horizontales de las horas y media horas (30 min) para cuadrícula fluida */}
      {hours.map((hour) => (
        <div
          key={hour}
          style={{ height: `${hourHeight}px` }}
          className="w-full border-b border-[color:var(--color-border-soft)] flex flex-col justify-between"
        >
          <div
            style={{ height: `${hourHeight / 2}px` }}
            className="w-full border-b border-dashed border-[color:var(--color-border-soft)]/40"
          />
          <div style={{ height: `${hourHeight / 2}px` }} className="w-full" />
        </div>
      ))}

      {/* Chips de sesión posicionados absolutamente */}
      {cell.chips.map((chip) => (
        <VerticalSessionChip
          key={chip.eventId}
          chip={chip}
          hourHeight={hourHeight}
          onOpenSession={onOpenSession}
          onSelectDay={() => onSelectDay(cell.dateISO)}
          onResizeEvent={onResizeEvent}
        />
      ))}
    </div>
  );
}

function VerticalSessionChip({
  chip,
  hourHeight,
  onOpenSession,
  onSelectDay,
  onResizeEvent,
}: {
  chip: ProgrammingDayChip;
  hourHeight: number;
  onOpenSession?: (sessionId: string) => void;
  onSelectDay?: () => void;
  onResizeEvent?: (eventId: string, startAtUtc: string, durationMin: number) => void;
}) {
  const isCompleted = chip.status === 'finished';
  const isDraft = chip.status === 'draft';
  const isPlayable = chip.status === 'planned' && chip.sourceModule === 'TrainingSession';
  const sportColor = chip.sportColor || defaultSportColor(chip.sport);

  // Si no tiene startAtUtc válido, usamos las 09:00 UTC por defecto.
  const startD = chip.startAtUtc ? new Date(chip.startAtUtc) : new Date();
  if (!chip.startAtUtc) {
    startD.setUTCHours(9, 0, 0, 0);
  }
  const defaultDuration = chip.durationMin || 480;

  const [tempStartOffset, setTempStartOffset] = useState<number>(0);
  const [tempDurationOffset, setTempDurationOffset] = useState<number>(0);

  const startHour = startD.getUTCHours() + startD.getUTCMinutes() / 60;
  const baseTop = startHour * hourHeight;
  const baseHeight = Math.max(28, (defaultDuration / 60) * hourHeight);

  const top = baseTop + tempStartOffset;
  const height = Math.max(28, baseHeight + tempDurationOffset - tempStartOffset);

  const isResizing = tempStartOffset !== 0 || tempDurationOffset !== 0;
  const currentStartMins = Math.round(startHour * 60 + (tempStartOffset / hourHeight) * 60);
  const snappedStartMins = Math.max(0, Math.min(23 * 60, Math.round(currentStartMins / 15) * 15));
  const startH = Math.floor(snappedStartMins / 60);
  const startM = snappedStartMins % 60;
  const liveStartTime = `${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')}`;

  const currentDurationMins = Math.max(
    15,
    Math.round(defaultDuration + ((tempDurationOffset - tempStartOffset) / hourHeight) * 60),
  );
  const currentEndMins = Math.min(24 * 60, snappedStartMins + currentDurationMins);
  const endH = Math.floor(currentEndMins / 60);
  const endM = currentEndMins % 60;
  const liveEndTime = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;

  const handlePointerDown = (e: React.PointerEvent, edge: 'top' | 'bottom') => {
    e.stopPropagation();
    e.preventDefault();
    const startY = e.clientY;
    const targetEl = e.currentTarget as HTMLElement;
    try {
      targetEl.setPointerCapture(e.pointerId);
    } catch {
      // fallback
    }

    let animationFrameId: number | null = null;

    const handleMove = (ev: PointerEvent) => {
      const deltaY = ev.clientY - startY;
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(() => {
        if (edge === 'bottom') {
          setTempDurationOffset(deltaY);
        } else {
          setTempStartOffset(deltaY);
        }
      });
    };

    const handleUp = (ev: PointerEvent) => {
      if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
      try {
        if (targetEl.hasPointerCapture(e.pointerId)) {
          targetEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // fallback
      }
      document.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerup', handleUp);

      const deltaY = ev.clientY - startY;
      const deltaMins = Math.round((deltaY / hourHeight) * 60);

      setTempStartOffset(0);
      setTempDurationOffset(0);

      if (deltaMins !== 0 && onResizeEvent) {
        if (edge === 'bottom') {
          const newDuration = Math.max(15, defaultDuration + deltaMins);
          onResizeEvent(chip.eventId, startD.toISOString(), newDuration);
        } else {
          const newStartD = new Date(startD.getTime() + deltaMins * 60000);
          const newDuration = Math.max(15, defaultDuration - deltaMins);
          onResizeEvent(chip.eventId, newStartD.toISOString(), newDuration);
        }
      }
    };

    document.addEventListener('pointermove', handleMove);
    document.addEventListener('pointerup', handleUp);
  };

  // Computar estilos para los 3 estados (Realizada, Planificada, Programada)
  let chipStyleClass =
    'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] border-[1.5px] border-[color:var(--color-card-border)]';
  let chipInlineStyle: React.CSSProperties = {};

  if (chip.sport || chip.sportColor) {
    if (isCompleted) {
      // REALIZADA: Fondo blanco, borde sólido 2px del deporte, texto ónix (alineado con session-card.tsx)
      chipStyleClass =
        'bg-[color:var(--color-surface)] border-2 border-solid text-[color:var(--color-text-strong)] shadow-2xs hover:shadow-md';
      chipInlineStyle = { borderColor: sportColor };
    } else if (isDraft) {
      // PLANIFICADA: Fondo tinte suave, borde punteado 1.5px del deporte, texto/icono teñidos
      chipStyleClass = 'border-[1.5px] border-dashed shadow-2xs hover:shadow-md';
      chipInlineStyle = {
        backgroundColor: `color-mix(in oklch, ${sportColor} 12%, transparent)`,
        borderColor: sportColor,
        // El color va en el FONDO y el BORDE, nunca en la tinta: un icono del mismo
        // color que su fondo no se ve.
        color: 'var(--color-on-zone)',
      };
    } else {
      // PROGRAMADA: Fondo de superficie (sin color sólido del deporte), icono del color del deporte
      chipStyleClass =
        'bg-[color:var(--color-surface)] border border-[color:var(--color-border-soft)] text-[color:var(--color-text-strong)] shadow-2xs hover:shadow-md';
      chipInlineStyle = {};
    }
  }

  const isShort = height < 44;

  return (
    <button
      key={chip.eventId}
      onClick={(e) => {
        e.stopPropagation();
        onSelectDay?.();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onOpenSession?.(chip.sessionId ?? chip.eventId);
      }}
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', chip.eventId);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className={cn(
        'absolute left-1 right-1 rounded-lg px-2 py-1 flex flex-col items-start justify-start gap-1 transition-[shadow,border-color,background-color] duration-150 hover:-translate-y-[1px] focus:outline-none cursor-grab active:cursor-grabbing overflow-hidden',
        chipStyleClass,
      )}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        zIndex: tempStartOffset || tempDurationOffset ? 40 : 10,
        ...chipInlineStyle,
      }}
    >
      {/* Handle top */}
      <div
        className="absolute top-0 left-0 right-0 h-2 cursor-ns-resize z-20 hover:bg-black/10 transition-colors"
        onPointerDown={(e) => handlePointerDown(e, 'top')}
      />

      {/* Badge con horario en directo durante el ajuste de duración/hora */}
      {isResizing && (
        <div className="absolute top-1.5 right-1.5 z-30 bg-black/90 text-[color:var(--color-primary)] text-3xs font-black px-1.5 py-0.5 rounded shadow-md pointer-events-none select-none">
          {liveStartTime} – {liveEndTime} ({currentDurationMins}m)
        </div>
      )}

      <div className={cn('flex items-center gap-1.5 w-full min-w-0', isShort && 'h-full')}>
        {chip.sport ? (
          isCompleted ? (
            // Tile badge para REALIZADA (alineado con session-card.tsx: sportColor bg + icono blanco)
            <span
              className="inline-flex size-[24px] shrink-0 items-center justify-center rounded-md shadow-2xs"
              style={{ backgroundColor: sportColor }}
            >
              <SportGlyph name={chip.sport} size={14} className="text-white" />
            </span>
          ) : isDraft ? (
            // Icono teñido para PLANIFICADA
            <SportGlyph
              name={chip.sport}
              size={15}
              style={{ color: 'var(--color-on-zone)' }}
              className="shrink-0"
            />
          ) : (
            // Icono del color del deporte para PROGRAMADA
            <SportGlyph
              name={chip.sport}
              size={15}
              className="shrink-0"
              style={{ color: sportColor }}
            />
          )
        ) : (
          <Icon
            name="calendar"
            size={14}
            className="shrink-0 text-[color:var(--color-text-strong)]"
          />
        )}

        <div className="flex flex-col min-w-0 flex-1 text-left">
          <span
            className={cn(
              'text-xs font-extrabold truncate leading-tight w-full',
              'text-[color:var(--color-text-strong)]',
            )}
          >
            {chip.title || chip.primaryLabel}
          </span>
          {!isShort && (chip.primaryLabel || chip.secondaryLabel) && (
            <span className="text-2xs font-semibold truncate leading-tight w-full mt-0.5 text-[color:var(--color-text-muted)]">
              {chip.primaryLabel && chip.title ? chip.primaryLabel : chip.secondaryLabel}
            </span>
          )}
        </div>

        {isPlayable && (
          <button
            type="button"
            className="flex shrink-0 items-center justify-center p-1 rounded-full text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)] transition-colors cursor-pointer -mr-1"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onOpenSession?.(chip.sessionId ?? chip.eventId);
            }}
            title="Programar sesión"
          >
            <Icon name="play" size={16} className="ml-[1px]" />
          </button>
        )}
      </div>

      {/* Handle bottom */}
      <div
        className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize z-20 hover:bg-black/10 transition-colors"
        onPointerDown={(e) => handlePointerDown(e, 'bottom')}
      />
    </button>
  );
}

function WeekTimeGridBody({
  week,
  hourHeight,
  onSelectDay,
  onOpenSession,
  onCreateFromTemplate,
  onMoveEvent,
  onResizeEvent,
}: {
  week?: ProgrammingDayCell[];
  hourHeight: number;
  onSelectDay: (dateISO: string) => void;
  onOpenSession?: (sessionId: string) => void;
  onCreateFromTemplate?: (templateId: string, dateISO: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onResizeEvent?: (eventId: string, startAtUtc: string, durationMin: number) => void;
}) {
  const hours = Array.from({ length: 24 }, (_, i) => i); // 00:00 to 23:00

  // Calculate current time position for the "Ahora" line
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  // Show "Ahora" line if we're within 00:00 and 23:00 (always true)
  const showNowLine = true;
  const nowTopPos = (currentHour + currentMinute / 60) * hourHeight;

  return (
    <div className="relative flex w-full" style={{ minHeight: `${24 * hourHeight}px` }}>
      {/* Columna de horas */}
      <div className="w-12 shrink-0 border-r border-[color:var(--color-border-soft)] relative z-10 bg-[color:var(--color-surface)]">
        {hours.map((hour) => (
          <div
            key={hour}
            style={{ height: `${hourHeight}px` }}
            className="w-full border-b border-[color:var(--color-border-soft)] flex items-center justify-center relative"
          >
            <span className="text-2xs font-bold text-[color:var(--color-text-muted)] select-none">
              {String(hour).padStart(2, '0')}:00
            </span>
          </div>
        ))}
        {showNowLine && (
          <div
            className="absolute left-0 w-full flex items-center justify-center pointer-events-none z-30"
            style={{ top: `${nowTopPos}px`, transform: 'translateY(-50%)' }}
          >
            <span className="bg-[color:var(--color-primary)] text-black text-3xs font-black px-1.5 py-0.5 rounded-full shadow-xs tracking-tight select-none">
              {'Ahora'}
            </span>
          </div>
        )}
      </div>

      {/* Grid de días */}
      <div className="flex flex-1 relative">
        {/* Línea horizontal de "Ahora" brillante */}
        {showNowLine && (
          <div
            className="absolute left-0 right-0 h-[2px] bg-[color:var(--color-primary)] shadow-[0_0_8px_rgba(202,255,0,0.6)] z-20 pointer-events-none"
            style={{ top: `${nowTopPos}px` }}
          />
        )}

        {week?.map((cell) => (
          <WeekDayColumn
            key={cell.dateISO}
            cell={cell}
            hours={hours}
            hourHeight={hourHeight}
            onSelectDay={onSelectDay}
            onOpenSession={onOpenSession}
            onCreateFromTemplate={onCreateFromTemplate}
            onMoveEvent={onMoveEvent}
            onResizeEvent={onResizeEvent}
          />
        ))}
      </div>
    </div>
  );
}
