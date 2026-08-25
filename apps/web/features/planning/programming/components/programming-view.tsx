'use client';

import { SessionEditorContainer } from '@/features/planning/sessions';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { AutoSkeleton, Button, Icon, tabPanelProps } from '@/shared/ui';
import { Trash2 } from 'lucide-react';
import { cloneElement, isValidElement, useEffect, useMemo, useState } from 'react';
import { DayDetail, SessionRow } from './programming-day-detail';

import { DaySelector, MonthGrid } from './programming-grid';
import { DayBarsChart, ProgrammingHeader } from './programming-header';
import type { ProgrammingViewProps } from './programming-view-props';
import { ProgrammingSidebarActivity } from './sidebar/programming-sidebar-activity';

export function ProgrammingView(props: ProgrammingViewProps) {
  const {
    dateRangeLabel,
    activeTab,
    monthGrid,
    dayDetail,
    dayLoading,
    apiSync,
    isSyncing,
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
    onResizeEvent,
    onCloseDayDetail,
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
    onDeleteEvent,
    onDuplicateEvent,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;

  // State for tabs
  const [sidebarTab, setSidebarTab] = useState<'resumen' | 'siku' | 'biblioteca'>('biblioteca');
  const [isDragOverSidebar, setIsDragOverSidebar] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isDeletingEffect, setIsDeletingEffect] = useState(false);

  useEffect(() => {
    const handleDragStart = () => setIsDragging(true);
    const handleDragEnd = () => {
      setIsDragging(false);
      setIsDragOverSidebar(false);
    };

    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('dragend', handleDragEnd);

    return () => {
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('dragend', handleDragEnd);
    };
  }, []);

  const showResumen = (!!dayDetail || dayLoading) && !openedSessionId;

  const selectedSessionDetail = useMemo(() => {
    if (!selectedActivityId || !dayDetail) return null;
    return dayDetail.sessions.find(
      (s) => s.sessionId === selectedActivityId || s.activityId === selectedActivityId,
    );
  }, [selectedActivityId, dayDetail]);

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
    } else if (showResumen) {
      setSidebarTab('resumen');
    } else {
      setSidebarTab((prev) => (prev === 'resumen' ? 'biblioteca' : prev));
    }
  }, [showResumen, openedSessionId]);

  const showSidebar = true;

  const currentWeek = useMemo(() => {
    return (
      monthGrid.weeks.find((week) => week.days.some((day) => day.isSelected)) ||
      monthGrid.weeks.find((week) => week.days.some((day) => day.isToday)) ||
      monthGrid.weeks[0]
    );
  }, [monthGrid.weeks]);

  const currentDay = useMemo(() => {
    return (
      currentWeek?.days.find((d) => d.isSelected) ||
      currentWeek?.days.find((d) => d.isToday) ||
      currentWeek?.days[0]
    );
  }, [currentWeek]);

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
        isSyncing={isSyncing}
        currentWeekDays={currentWeek?.days}
        daySelectorSlot={
          currentWeek && currentDay ? (
            <DaySelector
              week={currentWeek}
              selectedDate={currentDay.dateISO}
              onSelectDay={onSelectDay}
              className="mb-0 mt-2"
            />
          ) : undefined
        }
        rightExtra={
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
            <div className="flex flex-col w-full relative">
              {apiSync === 'loading' ? (
                <AutoSkeleton variant="calendar" />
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
                  activeView={activeTab}
                  onPrevPeriod={onPrevPeriod}
                  onNextPeriod={onNextPeriod}
                  onDeleteEvent={onDeleteEvent}
                  onDuplicateEvent={onDuplicateEvent}
                  renderInlineDetail={
                    openedSessionId
                      ? () => (
                          <div
                            id="session-inline-editor-container"
                            className="flex flex-col w-full"
                          >
                            <div className="py-2 min-h-[400px]">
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
              style={{ height: 'calc(100dvh - 11rem)' }}
            >
              {!openedSessionId && !showResumen && (
                <div className="flex w-full rounded-lg bg-[color:var(--color-surface-muted)] p-1 text-xs font-bold text-[color:var(--color-text-soft)]">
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
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes('text/plain')) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                  }
                }}
                onDragEnter={() => setIsDragOverSidebar(true)}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setIsDragOverSidebar(false);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOverSidebar(false);
                  setIsDragging(false);
                  setIsDeletingEffect(true);

                  const eventId = e.dataTransfer.getData('text/plain');
                  if (eventId && onDeleteEvent) {
                    onDeleteEvent(eventId);
                  }

                  setTimeout(() => {
                    setIsDeletingEffect(false);
                  }, 800);
                }}
                className={cn(
                  'flex flex-col w-full flex-1 min-h-0 bg-[color:var(--color-surface)] rounded-2xl shadow-sm border border-[color:var(--color-border-soft)] relative transition-all duration-200',
                  sidebarTab === 'siku' ? 'overflow-hidden' : 'p-5 overflow-y-auto',
                  sidebarTab !== 'siku' && 'gap-4',
                  isDragging && !isDragOverSidebar && 'border-dashed border-gray-400',
                  isDragOverSidebar &&
                    'border-dashed border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.15)]',
                )}
              >
                {/* Overlay de basura */}
                {(isDragging || isDragOverSidebar || isDeletingEffect) && (
                  <div
                    className={cn(
                      'absolute inset-0 z-50 flex flex-col items-center justify-center backdrop-blur-sm rounded-2xl transition-colors duration-200 overflow-hidden',
                      isDragOverSidebar || isDeletingEffect
                        ? 'bg-red-500/10'
                        : 'bg-[color:var(--color-surface-muted)]/80',
                    )}
                  >
                    {isDeletingEffect && (
                      <style>{`
                        @keyframes fallIn {
                          0% { transform: translate(-50%, -120px) scale(1) rotate(-5deg); opacity: 1; }
                          50% { transform: translate(-50%, -60px) scale(0.8) rotate(5deg); opacity: 1; }
                          100% { transform: translate(-50%, -15px) scale(0) rotate(15deg); opacity: 0; }
                        }
                        .animate-fall-in {
                          animation: fallIn 0.35s cubic-bezier(0.2, 0, 1, 1) forwards;
                        }
                        
                        @keyframes trashChomp {
                          0% { transform: scale(1); }
                          20% { transform: scale(1.15) translateY(-5px); }
                          40% { transform: scale(1.05) translateY(2px); }
                          60% { transform: scale(1.1) translateY(-2px); }
                          100% { transform: scale(1) translateY(0); }
                        }
                        .animate-trash-chomp {
                          animation: trashChomp 0.4s ease-out forwards;
                          animation-delay: 0.15s;
                        }
                      `}</style>
                    )}

                    {isDeletingEffect && (
                      <div className="absolute top-1/2 left-1/2 flex items-center justify-start px-2 gap-1.5 w-24 h-8 bg-[color:var(--color-surface)] border border-[color:var(--color-border-soft)] rounded-md shadow-md animate-fall-in z-10 origin-bottom">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <div className="w-12 h-1.5 bg-gray-300 rounded-full" />
                      </div>
                    )}

                    <div
                      className={cn(
                        'flex h-20 w-20 items-center justify-center rounded-full mb-4 shadow-sm transition-colors duration-200 relative z-20',
                        isDragOverSidebar || isDeletingEffect
                          ? 'bg-red-100 text-red-600'
                          : 'bg-gray-200 text-gray-500',
                        isDeletingEffect ? 'animate-trash-chomp' : '',
                      )}
                    >
                      <Trash2 size={40} strokeWidth={1.5} />
                    </div>
                    <span
                      className={cn(
                        'text-sm font-bold uppercase tracking-wider transition-colors duration-200',
                        isDragOverSidebar || isDeletingEffect ? 'text-red-600' : 'text-gray-600',
                      )}
                    >
                      {isDeletingEffect ? 'Eliminando...' : 'Soltar para eliminar'}
                    </span>
                  </div>
                )}
                {sidebarTab === 'resumen' &&
                  (!dayDetail && !dayLoading ? (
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
                        <div className="flex flex-col gap-6">
                          <DayDetail
                            detail={dayDetail}
                            loading={dayLoading}
                            onOpenSession={onOpenSession}
                            onCloseDayDetail={onCloseDayDetail}
                            chartSlot={
                              <DayBarsChart
                                weekDays={currentWeek?.days}
                                onPrevPeriod={onPrevPeriod}
                                onNextPeriod={onNextPeriod}
                              />
                            }
                          />
                        </div>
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
