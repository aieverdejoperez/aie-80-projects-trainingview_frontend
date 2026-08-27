'use client';

import { SessionEditorContainer } from '@/features/planning/sessions';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { AutoSkeleton, Button, Icon, tabPanelProps } from '@/shared/ui';
import { useEffect, useMemo, useState } from 'react';

import { DaySelector, MonthGrid } from './programming-grid';
import { ProgrammingHeader } from './programming-header';
import type { ProgrammingViewProps } from './programming-view-props';
import { ProgrammingSidebar } from './sidebar/programming-sidebar';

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
    selectedActivityId = null,
    activityVisibility,
    activityVisibilityLoading,
    activityVisibilityChanging,
    activityVisibilityError,
    onChangeActivityVisibility,
    onSelectActivity,
    openedSessionId = null,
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
              'grid w-full transition-all duration-300',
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
                'sticky top-6 self-start h-[calc(100dvh-11rem)]',
                showSidebar ? 'block' : 'hidden',
              )}
            >
              <ProgrammingSidebar
                dayDetail={dayDetail}
                dayLoading={dayLoading}
                openedSessionId={openedSessionId}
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
                onCloseDayDetail={onCloseDayDetail}
                onPrevPeriod={onPrevPeriod}
                onNextPeriod={onNextPeriod}
                currentWeek={currentWeek}
                sikuSlot={sikuSlot}
                librarySlot={librarySlot}
                onDeleteEvent={onDeleteEvent}
                sidebarTab={sidebarTab}
                setSidebarTab={setSidebarTab}
                showResumen={showResumen}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
