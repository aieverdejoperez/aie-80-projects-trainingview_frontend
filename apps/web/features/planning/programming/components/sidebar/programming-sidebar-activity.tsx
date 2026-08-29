import { Button, Icon, SportGlyph, Text } from '@/shared/ui';
import type { ActivityVisibilityResponse } from '../../api/contracts/activity-visibility.contract';
import { ActivityVisibilityControl } from '../activity-visibility-control';
import type { ProgrammingDaySessionVM } from '../programming-view-props';

interface ProgrammingSidebarActivityProps {
  selectedActivityId: string;
  selectedSessionDetail: ProgrammingDaySessionVM;
  activityVisibility: ActivityVisibilityResponse | undefined;
  activityVisibilityLoading: boolean;
  activityVisibilityChanging: boolean;
  activityVisibilityError: boolean;
  t: Record<string, string | undefined>;
  onChangeActivityVisibility?: (visibility: boolean | null) => void;
  onOpenSession: (sessionId: string) => void;
  onSelectActivity?: (activityId: string | null) => void;
}

export function ProgrammingSidebarActivity({
  selectedSessionDetail,
  activityVisibility,
  activityVisibilityLoading,
  activityVisibilityChanging,
  activityVisibilityError,
  t,
  onChangeActivityVisibility,
  onOpenSession,
  onSelectActivity,
}: ProgrammingSidebarActivityProps) {
  return (
    <div className="flex flex-col gap-6 p-2">
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {(() => {
              const isCompleted = selectedSessionDetail.status === 'finished';
              const isDraft = selectedSessionDetail.status === 'planned';
              const sportColor = selectedSessionDetail.sportColor || 'var(--color-text-faint)';

              if (selectedSessionDetail.sport === null && !selectedSessionDetail.sportColor) {
                return (
                  <span
                    aria-hidden
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)]"
                  />
                );
              }
              if (isCompleted) {
                return (
                  <span
                    aria-hidden
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border-2 shadow-xs"
                    style={{
                      backgroundColor: sportColor,
                      borderColor: sportColor,
                    }}
                  >
                    <SportGlyph
                      name={selectedSessionDetail.sport ?? undefined}
                      size={20}
                      className="text-white"
                    />
                  </span>
                );
              }
              if (isDraft) {
                return (
                  <span
                    aria-hidden
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-dashed shadow-xs"
                    style={{
                      backgroundColor: `color-mix(in oklch, ${sportColor} 12%, transparent)`,
                      borderColor: sportColor,
                      color: 'var(--color-on-zone)',
                    }}
                  >
                    <SportGlyph
                      name={selectedSessionDetail.sport ?? undefined}
                      size={20}
                      style={{ color: 'var(--color-on-zone)' }}
                    />
                  </span>
                );
              }
              return (
                <span
                  aria-hidden
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl shadow-xs"
                  style={{ backgroundColor: sportColor }}
                >
                  <SportGlyph
                    name={selectedSessionDetail.sport ?? undefined}
                    size={20}
                    className="text-[color:var(--color-on-zone)]"
                  />
                </span>
              );
            })()}
            <div className="flex flex-col min-w-0 flex-1">
              <Text className="text-sm font-bold text-[color:var(--color-text-strong)] leading-tight truncate">
                {selectedSessionDetail.title}
              </Text>
              <Text tone="faint" className="text-xs font-medium truncate">
                {selectedSessionDetail.metaLabel}
              </Text>
            </div>
          </div>
          <div className="flex items-start gap-2 shrink-0">
            <Text className="shrink-0 text-sm font-bold text-[color:var(--color-text-strong)] tabular-nums pt-1 pr-2">
              {selectedSessionDetail.timeLabel}
            </Text>
            {onSelectActivity && (
              <button
                type="button"
                onClick={() => onSelectActivity(null)}
                className="flex size-7 items-center justify-center rounded-full text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] transition-colors cursor-pointer"
                title="Cerrar"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
        </div>

        {onChangeActivityVisibility && (
          <div className="flex justify-end pr-1">
            <ActivityVisibilityControl
              visibility={activityVisibility}
              loading={activityVisibilityLoading}
              changing={activityVisibilityChanging}
              error={activityVisibilityError}
              labels={{
                inherit: t.visibility_inherit ?? '',
                public: t.visibility_public ?? '',
                private: t.visibility_private ?? '',
                loading: t.visibility_loading ?? '',
                saving: t.visibility_saving ?? '',
                error: t.visibility_error ?? '',
                label: t.visibility_activity_label ?? '',
                origin: {
                  activity: t.visibility_origin_activity ?? '',
                  planification: t.visibility_origin_planification ?? '',
                  season: t.visibility_origin_season ?? '',
                  safe_default: t.visibility_origin_safe_default ?? '',
                },
                safeDefault: t.visibility_safe_default ?? '',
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
  );
}
