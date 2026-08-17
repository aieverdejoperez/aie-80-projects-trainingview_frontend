'use client';

import { SessionEditorContainer } from '@/features/planning/sessions';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { AutoSkeleton, Button, Card, Icon, SportGlyph, Text, tabPanelProps } from '@/shared/ui';
import { Minus, Plus, X } from 'lucide-react';
import { cloneElement, isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityVisibilityControl } from './activity-visibility-control';
import { DayDetail, SessionRow } from './programming-day-detail';

import { MonthGrid } from './programming-grid';
import { ProgrammingHeader } from './programming-header';
import type { ProgrammingViewProps } from './programming-view-props';
import { WeekTimeGridBody } from './programming-week-grid';

export function ProgrammingView(props: ProgrammingViewProps) {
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
    onOpenSession,
    onExpandDay,
    onCreate,
    onCreateFromTemplate,
    onMoveEvent,
    onCloseDayDetail,
    onResizeEvent,
    selectedActivityId,
    activityVisibility,
    activityVisibilityLoading,
    activityVisibilityChanging,
    activityVisibilityError,
    onChangeActivityVisibility,
    onSelectActivity,
    openedSessionId,
    openedSessionPlan,
    onCloseSession,
    sikuSlot,
    librarySlot,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const isWeekView = activeTab === 'week';

  // State for tabs
  const [sidebarTab, setSidebarTab] = useState<'resumen' | 'siku' | 'biblioteca'>(
    isWeekView ? 'resumen' : 'biblioteca',
  );

  const showResumen = (!!dayDetail || dayLoading) && !openedSessionId;

  const selectedSessionDetail = useMemo(() => {
    if (!selectedActivityId || !dayDetail) return null;
    return dayDetail.sessions.find(
      (s) => s.sessionId === selectedActivityId || s.activityId === selectedActivityId,
    );
  }, [selectedActivityId, dayDetail]);

  // En mes, si hay resumen se auto-cambia. En semana, el resumen siempre está (resumen global o del día).
  useEffect(() => {
    if (openedSessionId) {
      setSidebarTab('siku');
      // Hacer scroll hacia abajo para que el usuario vea que se abrió el editor
      setTimeout(() => {
        const el = document.getElementById('session-inline-editor-container');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 300);
    } else if (!isWeekView) {
      if (showResumen) {
        setSidebarTab('resumen');
      } else {
        setSidebarTab((prev) => (prev === 'resumen' ? 'biblioteca' : prev));
      }
    }
  }, [showResumen, isWeekView, openedSessionId]);

  const showSidebar = true;

  // Zoom logic for week view
  const [hourHeight, setHourHeight] = useState<number>(34);

  const currentWeek = useMemo(() => {
    return (
      monthGrid.weeks.find((week) => week.days.some((day) => day.isSelected)) ||
      monthGrid.weeks.find((week) => week.days.some((day) => day.isToday)) ||
      monthGrid.weeks[0]
    );
  }, [monthGrid.weeks]);

  // Editable stats for week view
  const [editableStats, setEditableStats] = useState<Record<string, string>>({});
  const [editingStatLabel, setEditingStatLabel] = useState<string | null>(null);

  const handleStatChange = (label: string, newVal: string) => {
    setEditableStats((prev) => ({ ...prev, [label]: newVal }));
  };

  const weekStats = dayDetail?.weekStats || [
    { icon: 'programming', label: 'DURACIÓN', value: '0m' },
    { icon: 'route', label: 'DISTANCIA', value: '0 km' },
    { icon: 'line', label: 'SESIONES', value: '0' },
    { icon: 'zap', label: 'CARGA', value: '0 TSS' },
  ];

  // Drag to scroll logic for week view
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingScrollRef = useRef(false);
  const dragStartYRef = useRef(0);
  const initialScrollTopRef = useRef(0);

  const handleGridPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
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
    if (isWeekView && scrollContainerRef.current) {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const nowTopPos = (currentHour + currentMinute / 60) * hourHeight;
      scrollContainerRef.current.scrollTop = Math.max(0, nowTopPos - 100);
    }
  }, [hourHeight, isWeekView]);

  return (
    <div
      data-page-id="PAGE-R011.C001-Programming-Calendar"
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
          isWeekView ? (
            <div className="flex items-center gap-2">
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
          ) : (
            <Button
              eventId="planning.calendar.create"
              variant="primary"
              size="sm"
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] hover:bg-[color:var(--color-primary)]/90"
              onClick={() => onCreate()}
            >
              <Icon name="plus" size={14} />
              AÑADIR SESIÓN
            </Button>
          )
        }
      />

      <div {...tabPanelProps('programming', activeTab)} className="flex flex-col gap-6">
        {apiSync === 'error' ? (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
            {t.sync_error}
          </div>
        ) : (
          <div
            className={cn(
              'grid items-start w-full transition-all duration-300',
              showSidebar ? 'grid-cols-1 lg:grid-cols-[1fr_380px] gap-6' : 'grid-cols-1 gap-0',
            )}
          >
            {/* Grid column */}
            <div
              className={cn(
                'flex flex-col w-full relative',
                isWeekView &&
                  'h-[calc(100vh-180px)] bg-[color:var(--color-surface)] rounded-xl border border-[color:var(--color-card-border)] overflow-hidden shadow-sm',
              )}
            >
              {apiSync === 'loading' ? (
                <AutoSkeleton variant="calendar" />
              ) : isWeekView ? (
                <div
                  ref={scrollContainerRef}
                  onPointerDown={handleGridPointerDown}
                  onPointerMove={handleGridPointerMove}
                  onPointerUp={handleGridPointerUp}
                  onPointerCancel={handleGridPointerUp}
                  className="overflow-y-auto relative bg-[color:var(--color-surface)] touch-pan-y cursor-grab active:cursor-grabbing"
                >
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
                    selectedActivityId={selectedActivityId}
                  />
                </div>
              ) : (
                <MonthGrid
                  grid={monthGrid}
                  dayDetail={dayDetail}
                  onSelectDay={onSelectDay}
                  onExpandDay={onExpandDay}
                  onCreate={onCreate}
                  onCreateFromTemplate={onCreateFromTemplate}
                  onOpenSession={onOpenSession}
                  onMoveEvent={onMoveEvent}
                  onSelectActivity={onSelectActivity}
                  selectedActivityId={selectedActivityId}
                  renderInlineDetail={
                    openedSessionId
                      ? () => (
                          <div
                            id="session-inline-editor-container"
                            className="flex flex-col w-full bg-[color:var(--color-surface-muted)] rounded-2xl shadow-sm border border-[color:var(--color-border-soft)] overflow-hidden"
                          >
                            <div className="flex shrink-0 items-center justify-between border-b border-[color:var(--color-border-soft)] px-4 py-3 bg-[color:var(--color-surface)]">
                              <div>
                                <h3 className="text-sm font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
                                  Editor de Sesión · SIKU
                                </h3>
                              </div>
                              <Button
                                eventId="planning.calendar.session_detail.close"
                                variant="ghost"
                                size="sm"
                                onClick={onCloseSession}
                                title="Cerrar"
                                className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs transition hover:bg-[color:var(--color-surface-muted)] cursor-pointer"
                              >
                                <X size={16} />
                              </Button>
                            </div>
                            <div className="p-2 min-h-[400px]">
                              <SessionEditorContainer
                                sessionId={openedSessionId}
                                sessionPlan={openedSessionPlan}
                              />
                            </div>
                          </div>
                        )
                      : undefined
                  }
                />
              )}
            </div>

            {/* Sidebar column */}
            <div
              className={cn(
                'flex-col gap-4 w-full sticky top-6 self-start',
                showSidebar ? 'flex' : 'hidden',
              )}
              style={{ maxHeight: 'calc(100vh - 3rem)' }}
            >
              {!openedSessionId && (
                <div className="flex w-full rounded-lg bg-[color:var(--color-surface-muted)] p-1 text-xs font-bold text-[color:var(--color-text-soft)]">
                  {(!isWeekView ? showResumen : true) && (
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
                  )}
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
              )}

              <div
                className={cn(
                  'flex flex-col w-full flex-1 min-h-0 bg-[color:var(--color-surface)] rounded-2xl shadow-sm border border-[color:var(--color-border-soft)]',
                  isWeekView && sidebarTab === 'resumen'
                    ? 'pb-6 overflow-y-auto'
                    : sidebarTab === 'siku'
                      ? 'overflow-hidden'
                      : 'p-5 overflow-y-auto',
                  (!isWeekView || sidebarTab !== 'resumen') && sidebarTab !== 'siku' && 'gap-4',
                )}
              >
                {sidebarTab === 'resumen' &&
                  (isWeekView ? (
                    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 px-5 pt-5">
                      <Card
                        padding="lg"
                        radius="lg"
                        className="border-[color:var(--color-card-border)]"
                      >
                        <Text className="text-base font-bold text-[color:var(--color-text-strong)] mb-4">
                          Resumen semana
                        </Text>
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
                                    <Icon
                                      name={stat.icon as React.ComponentProps<typeof Icon>['name']}
                                      size={14}
                                    />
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
                      <Card
                        padding="lg"
                        radius="lg"
                        className="border-[color:var(--color-card-border)]"
                      >
                        <Text className="text-base font-bold text-[color:var(--color-text-strong)] mb-4">
                          Distribución por zonas
                        </Text>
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
                          {[516, 517, 518, 519, 520, 521].map((weekNum, idx) => {
                            const isCurrent = idx === 5;
                            const heights = ['h-16', 'h-14', 'h-14', 'h-14', 'h-[90%]', 'h-14'];
                            const values = [600, 516, 510, 517, 680, 518];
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
                  ) : !dayDetail && !dayLoading ? (
                    <div className="flex flex-col items-center justify-center h-full text-center py-10 px-4 text-[color:var(--color-text-soft)]">
                      <Icon name="calendar" size={32} className="mb-4 opacity-50" />
                      <p className="text-sm font-medium">
                        Selecciona un día en el calendario para ver el resumen de la jornada.
                      </p>
                    </div>
                  ) : (
                    <>
                      {selectedActivityId && selectedSessionDetail ? (
                        <div className="flex flex-col gap-6 p-2">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs"
                                style={{
                                  backgroundColor:
                                    selectedSessionDetail.sportColor ||
                                    'var(--color-surface-muted)',
                                }}
                              >
                                <SportGlyph
                                  name={selectedSessionDetail.sport ?? undefined}
                                  size={20}
                                  className="text-white"
                                />
                              </span>
                              <div className="flex flex-col min-w-0">
                                <Text className="text-sm font-bold text-[color:var(--color-text-strong)] leading-tight truncate">
                                  {selectedSessionDetail.title}
                                </Text>
                                <Text tone="faint" className="text-xs font-medium truncate">
                                  {selectedSessionDetail.metaLabel}
                                </Text>
                              </div>
                            </div>
                            {onChangeActivityVisibility && (
                              <div className="shrink-0 mt-0.5">
                                <ActivityVisibilityControl
                                  visibility={activityVisibility}
                                  loading={activityVisibilityLoading ?? false}
                                  changing={activityVisibilityChanging ?? false}
                                  error={activityVisibilityError ?? false}
                                  labels={{
                                    inherit: t.visibility_inherit,
                                    public: t.visibility_public,
                                    private: t.visibility_private,
                                    loading: t.visibility_loading,
                                    saving: t.visibility_saving,
                                    error: t.visibility_error,
                                    label: t.visibility_activity_label,
                                    origin: {
                                      activity: t.visibility_origin_activity,
                                      planification: t.visibility_origin_planification,
                                      season: t.visibility_origin_season,
                                      safe_default: t.visibility_origin_safe_default,
                                    },
                                    safeDefault: t.visibility_safe_default,
                                  }}
                                  onChange={onChangeActivityVisibility}
                                />
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col gap-2 pt-2">
                            <Button
                              eventId="planning.calendar.open_session"
                              variant="primary"
                              size="md"
                              className="w-full flex items-center justify-center gap-2"
                              onClick={() => onOpenSession(selectedSessionDetail.sessionId)}
                            >
                              Abrir en el editor
                            </Button>

                            <Button
                              eventId="planning.calendar.select_activity"
                              variant="ghost"
                              size="md"
                              className="w-full text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]"
                              onClick={() => onSelectActivity?.(null)}
                            >
                              Volver a vista del día
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <DayDetail
                          detail={dayDetail}
                          loading={dayLoading}
                          onOpenSession={onOpenSession}
                          onCloseDayDetail={onCloseDayDetail}
                        />
                      )}
                    </>
                  ))}
                {sidebarTab === 'siku' &&
                  (isValidElement(sikuSlot)
                    ? cloneElement(
                        sikuSlot as React.ReactElement<{ contextElement?: React.ReactNode }>,
                        {
                          contextElement: selectedSessionDetail ? (
                            <div className="pointer-events-none mb-1">
                              <SessionRow session={selectedSessionDetail} onOpen={() => {}} />
                            </div>
                          ) : undefined,
                        },
                      )
                    : sikuSlot)}
                {sidebarTab === 'biblioteca' && librarySlot}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
