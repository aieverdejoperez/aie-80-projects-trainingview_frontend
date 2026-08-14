'use client';

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { AutoSkeleton, Button, Icon, tabPanelProps } from '@/shared/ui';
import { ActivityVisibilityControl } from './activity-visibility-control';
import { DayDetail } from './calendar-day-detail';

import { MonthGrid } from './calendar-grid';
import { CalendarHeader } from './calendar-header';
import type { CalendarViewProps } from './calendar-view-props';

export function CalendarMonthView(props: CalendarViewProps) {
  const {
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
    onMoveEvent,
    onCloseDayDetail,
    selectedActivityId,
    activityVisibility,
    activityVisibilityLoading,
    activityVisibilityChanging,
    activityVisibilityError,
    onChangeActivityVisibility,
    onSelectActivity,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;

  // El panel no tiene interruptor propio: existe cuando hay un día abierto.
  const showSidebar = Boolean(dayDetail || dayLoading);

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar-Month"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      {/* Header específico de Mes */}
      <CalendarHeader
        dateRangeLabel={props.dateRangeLabel}
        activeTab={activeTab}
        periodLabel={periodLabel}
        onPrevPeriod={onPrevPeriod}
        onNextPeriod={onNextPeriod}
        onChangeTab={onChangeTab}
        onFilterChange={onFilterChange}
      />

      {/* Layout Grid + Sidebar */}
      <div {...tabPanelProps('calendar', activeTab)} className="flex flex-col gap-6">
        {apiSync === 'error' ? (
          <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
            {t.sync_error}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 items-start w-full transition-all duration-300">
            {/* Month Grid */}
            <div className="flex flex-col w-full gap-4 relative">
              {apiSync === 'loading' ? (
                <AutoSkeleton variant="calendar" />
              ) : (
                <MonthGrid
                  grid={monthGrid}
                  dayDetail={dayDetail}
                  onSelectDay={onSelectDay}
                  onExpandDay={onExpandDay}
                  onCreate={onCreate}
                  onOpenSession={onOpenSession}
                  onMoveEvent={onMoveEvent}
                  onSelectActivity={onSelectActivity}
                  renderInlineDetail={
                    showSidebar
                      ? () => (
                          <div className="flex flex-col gap-4 w-full bg-[color:var(--color-surface)] p-5 rounded-2xl shadow-sm border border-[color:var(--color-border-soft)]">
                            <DayDetail
                              detail={dayDetail}
                              loading={dayLoading}
                              onOpenSession={onOpenSession}
                              onCloseDayDetail={onCloseDayDetail}
                            />
                            {selectedActivityId && onChangeActivityVisibility ? (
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
                            ) : null}
                            <Button
                              eventId="planning.calendar.create"
                              variant="primary"
                              size="lg"
                              className="w-full font-bold shadow-md bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] rounded-xl mt-2"
                              onClick={() => onCreate()}
                            >
                              <Icon name="plus" size={16} className="mr-2" />
                              AÑADIR SESIÓN
                            </Button>
                          </div>
                        )
                      : undefined
                  }
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
