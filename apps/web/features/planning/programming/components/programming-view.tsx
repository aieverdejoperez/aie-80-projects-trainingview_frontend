'use client';

import { SessionEditorContainer } from '@/features/planning/sessions';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { AutoSkeleton, Button, Icon, tabPanelProps } from '@/shared/ui';
import { X } from 'lucide-react';
import { cloneElement, isValidElement, useEffect, useMemo, useState } from 'react';
import { DayDetail, SessionRow } from './programming-day-detail';

import { MonthGrid } from './programming-grid';
import { ProgrammingHeader } from './programming-header';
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

  // State for tabs
  const [sidebarTab, setSidebarTab] = useState<'resumen' | 'siku' | 'biblioteca'>('biblioteca');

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
        currentWeekDays={currentWeek?.days}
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
                  {showResumen && (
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
                  sidebarTab === 'siku' ? 'overflow-hidden' : 'p-5 overflow-y-auto',
                  sidebarTab !== 'siku' && 'gap-4',
                )}
              >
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
