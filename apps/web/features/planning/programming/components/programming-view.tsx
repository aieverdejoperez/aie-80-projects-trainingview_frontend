'use client';

import { SessionEditorContainer } from '@/features/planning/sessions';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { AutoSkeleton, Button, Icon, Text, tabPanelProps } from '@/shared/ui';
import { Minus, Plus, X } from 'lucide-react';
import { cloneElement, isValidElement, useEffect, useMemo, useState } from 'react';
import { DayDetail, SessionRow } from './programming-day-detail';

import { MonthGrid } from './programming-grid';
import { ProgrammingHeader } from './programming-header';
import type { ProgrammingViewProps } from './programming-view-props';
import { WeekTimeGridBody } from './programming-week-grid';
import { ProgrammingSidebarActivity } from './sidebar/programming-sidebar-activity';
import { ProgrammingSidebarSummary } from './sidebar/programming-sidebar-summary';
import { useWeekGridScroll } from './use-week-grid-scroll';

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
  const { scrollContainerRef, pointerHandlers } = useWeekGridScroll(hourHeight, isWeekView);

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
                  {...pointerHandlers}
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
                    <ProgrammingSidebarSummary
                      weekStats={weekStats}
                      editableStats={editableStats}
                      editingStatLabel={editingStatLabel}
                      onStatChange={handleStatChange}
                      onSetEditingStatLabel={setEditingStatLabel}
                    />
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
                        <ProgrammingSidebarActivity
                          selectedActivityId={selectedActivityId}
                          selectedSessionDetail={selectedSessionDetail}
                          activityVisibility={activityVisibility}
                          activityVisibilityLoading={activityVisibilityLoading ?? false}
                          activityVisibilityChanging={activityVisibilityChanging ?? false}
                          activityVisibilityError={activityVisibilityError ?? false}
                          t={t}
                          onChangeActivityVisibility={onChangeActivityVisibility}
                          onOpenSession={onOpenSession}
                          onSelectActivity={onSelectActivity}
                        />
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
                        sikuSlot as React.ReactElement<{
                          contextElement?: React.ReactNode;
                        }>,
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
