'use client';

// figma-frame: /planning/calendar
// calendar-view.tsx — visual PURO de la pantalla calendar (visión CEO Martí, TV-707).
//
// Recibe CalendarViewProps y emite eventos; NO importa store ni api/ (guard B8). Todo el
// render rico (selector multi-calendario, agrupación por los 3 bloques, panel resumen) se
// alimenta de los datos del CONTRATO enriquecido que el container deriva — ya NO del store
// local (lib/data/calendar-store). MetricsPanel queda QUITADO (decisión TV-707).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Card, Heading, Pill, Text } from '@/shared/ui';
import type {
  CalendarBlockGroup,
  CalendarOption,
  CalendarSummaryVM,
  CalendarViewProps,
} from './calendar-view-props';

const BLOCK_TONE: Record<CalendarBlockGroup['block'], 'primary' | 'neutral'> = {
  deportiva: 'primary',
  profesional: 'neutral',
  alimentacion: 'neutral',
};

function formatMin(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

export function CalendarView(props: CalendarViewProps) {
  const {
    calendars,
    selectedCalendarId,
    blockGroups,
    summary,
    apiSync,
    apiEventCount,
    creatingCalendar,
    onSelectCalendar,
    onCreate,
    onCreateCalendar,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar"
      data-figma-frame="R011.C001"
      className="flex w-full max-w-[1200px] flex-col gap-5"
    >
      <header className="flex flex-col gap-1">
        <Heading level={1} className="text-xl">
          {t.title}
        </Heading>
        <Text tone="muted" className="text-sm">
          {t.subtitle}
        </Text>
      </header>

      <CalendarSelector
        calendars={calendars}
        selectedCalendarId={selectedCalendarId}
        creatingCalendar={creatingCalendar}
        onSelectCalendar={onSelectCalendar}
        onCreate={onCreate}
        onCreateCalendar={onCreateCalendar}
      />

      {apiSync === 'loading' && (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-text-muted)]">
          {t.sync_loading}
        </div>
      )}

      {apiSync === 'error' && (
        <div className="rounded-xl border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
          {t.sync_error}
        </div>
      )}

      {apiSync === 'ready' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-5">
            {blockGroups.length === 0 ? (
              <Card padding="lg" radius="lg">
                <Text tone="muted" className="text-sm">
                  {t.empty_range}
                </Text>
              </Card>
            ) : (
              blockGroups.map((group) => <BlockSection key={group.block} group={group} />)
            )}
          </div>

          <div className="min-w-0">
            <SummaryPanel summary={summary} />
          </div>
        </div>
      )}

      <ApiSyncHint apiSync={apiSync} apiEventCount={apiEventCount} />
    </div>
  );
}

function CalendarSelector({
  calendars,
  selectedCalendarId,
  creatingCalendar,
  onSelectCalendar,
  onCreate,
  onCreateCalendar,
}: Pick<
  CalendarViewProps,
  | 'calendars'
  | 'selectedCalendarId'
  | 'creatingCalendar'
  | 'onSelectCalendar'
  | 'onCreate'
  | 'onCreateCalendar'
>) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Text tone="muted" className="mr-1 text-2xs uppercase tracking-widest">
        {t.selector_label}
      </Text>
      <div
        className="flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label={t.selector_group_label}
      >
        {calendars.map((cal) => (
          <CalendarTab
            key={cal.calendarId}
            calendar={cal}
            active={cal.calendarId === selectedCalendarId}
            onSelect={onSelectCalendar}
          />
        ))}
        <Button
          eventId="planning.calendar.create_calendar"
          variant="ghost"
          size="sm"
          loading={creatingCalendar}
          disabled={creatingCalendar}
          onClick={() => onCreateCalendar()}
        >
          {t.new_calendar}
        </Button>
      </div>
      <div className="ml-auto">
        <Button
          eventId="planning.calendar.create"
          variant="primary"
          size="sm"
          onClick={() => onCreate()}
        >
          {t.new_session}
        </Button>
      </div>
    </div>
  );
}

function CalendarTab({
  calendar,
  active,
  onSelect,
}: {
  calendar: CalendarOption;
  active: boolean;
  onSelect: (calendarId: string) => void;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  return (
    <Button
      eventId="planning.calendar.select"
      eventProps={{ calendarId: calendar.calendarId }}
      variant={active ? 'secondary' : 'ghost'}
      size="sm"
      role="tab"
      aria-selected={active}
      onClick={() => onSelect(calendar.calendarId)}
    >
      <span
        aria-hidden
        className="size-2 rounded-[var(--radius-pill)]"
        style={{ backgroundColor: `var(--color-${calendar.color})` }}
      />
      {calendar.name}
      {calendar.isDefault && (
        <span className="text-2xs text-[color:var(--color-text-faint)]">{t.default_suffix}</span>
      )}
    </Button>
  );
}

function BlockSection({ group }: { group: CalendarBlockGroup }) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Pill variant="outline" tone={BLOCK_TONE[group.block]}>
          {group.label}
        </Pill>
        <Text tone="faint" className="text-2xs">
          {group.events.length} {group.events.length === 1 ? t.events_one : t.events_other}
        </Text>
      </div>
      <div className="flex flex-col gap-2">
        {group.events.map((ev) => (
          <Card key={ev.eventId} padding="md" radius="lg" className="gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <Text className="font-semibold text-sm text-[color:var(--color-text-strong)]">
                {ev.title}
              </Text>
              <Text tone="muted" className="text-2xs uppercase tracking-widest">
                {ev.dayLabel} · {ev.timeLabel}
              </Text>
            </div>
            {ev.subtitle && (
              <Text tone="muted" className="text-xs">
                {ev.subtitle}
              </Text>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-3 text-2xs text-[color:var(--color-text-faint)]">
              <span>{formatMin(ev.durationMin)}</span>
              {ev.load > 0 && (
                <span>
                  {t.load_prefix} {ev.load}
                </span>
              )}
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

function SummaryPanel({ summary }: { summary: CalendarSummaryVM | null }) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  if (!summary) {
    return (
      <Card padding="lg" radius="lg">
        <Text tone="muted" className="text-sm">
          {t.summary_loading}
        </Text>
      </Card>
    );
  }

  return (
    <Card padding="lg" radius="lg" className="gap-4">
      <Heading level={2} className="text-sm uppercase tracking-widest">
        {t.summary_title}
      </Heading>

      <div className="grid grid-cols-3 gap-3">
        <SummaryStat label={t.stat_volume} value={String(summary.volume)} />
        <SummaryStat label={t.stat_time} value={formatMin(summary.totalTimeMin)} />
        <SummaryStat label={t.stat_load} value={String(summary.totalLoad)} />
      </div>

      <div className="flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
        <Text tone="muted" className="text-2xs uppercase tracking-widest">
          {t.by_block}
        </Text>
        {summary.byBlock.map((b) => (
          <div key={b.block} className="flex items-center justify-between gap-2">
            <Text className="text-xs text-[color:var(--color-text-strong)]">{b.label}</Text>
            <Text tone="faint" className="text-2xs">
              {b.volume} · {formatMin(b.totalTimeMin)} · {t.load_prefix.toLowerCase()} {b.totalLoad}
            </Text>
          </div>
        ))}
      </div>
    </Card>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <Text className="font-semibold text-base text-[color:var(--color-text-strong)]">{value}</Text>
      <Text tone="muted" className="text-2xs uppercase tracking-widest">
        {label}
      </Text>
    </div>
  );
}

function ApiSyncHint({
  apiSync,
  apiEventCount,
}: {
  apiSync: CalendarViewProps['apiSync'];
  apiEventCount: number;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const label =
    apiSync === 'loading'
      ? t.hint_loading
      : apiSync === 'error'
        ? t.hint_error
        : `${t.hint_ok} · ${apiEventCount} ${t.events_other}`;
  return (
    <span
      className="font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]"
      title="Estado de los endpoints del calendario (MSW en dev)"
    >
      {label}
    </span>
  );
}
