'use client';

// figma-frame: 16893-16509
// calendar-view.tsx — visual PURO de la pantalla calendar (Figma node 16893-16509).
//
// Recibe CalendarViewProps y emite eventos; NO importa store ni api/ (guard B8). El diseño
// es de dos columnas: grid de MES (cabeceras L M X J V S D + celdas de día con chips de
// sesión) a la izquierda + sidebar de DETALLE del día a la derecha (sesiones, KPIs, zonas,
// estado de forma, resumen de semana). Copy por useDict, tokens var(--*), primitivas
// canónicas. Geometría/colores fieles al frame (sidebar 380px, grid 6×7, chip icono+texto).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Card, Heading, Icon, Pill, SportGlyph, Text } from '@/shared/ui';
import type {
  CalendarDayCell,
  CalendarDayChip,
  CalendarDayDetailVM,
  CalendarDaySessionVM,
  CalendarLoadLevel,
  CalendarOption,
  CalendarViewProps,
  CalendarViewTab,
} from './calendar-view-props';

const LOAD_TONE: Record<CalendarLoadLevel, 'danger' | 'primary' | 'neutral'> = {
  alta: 'danger',
  media: 'primary',
  baja: 'neutral',
};

export function CalendarView(props: CalendarViewProps) {
  const {
    calendars,
    selectedCalendarId,
    dateRangeLabel,
    activeTab,
    sportFilterLabel,
    monthGrid,
    dayDetail,
    apiSync,
    dayLoading,
    apiEventCount,
    creatingCalendar,
    onPrevCalendar,
    onNextCalendar,
    onChangeTab,
    onToggleSportFilter,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
    onCreateCalendar,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const selected = calendars.find((c) => c.calendarId === selectedCalendarId) ?? null;

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar"
      data-figma-frame="16893-16509"
      className="flex w-full flex-col gap-4"
    >
      <CalendarHeader
        selected={selected}
        dateRangeLabel={dateRangeLabel}
        activeTab={activeTab}
        sportFilterLabel={sportFilterLabel}
        creatingCalendar={creatingCalendar}
        onPrevCalendar={onPrevCalendar}
        onNextCalendar={onNextCalendar}
        onChangeTab={onChangeTab}
        onToggleSportFilter={onToggleSportFilter}
        onCreate={onCreate}
        onCreateCalendar={onCreateCalendar}
      />

      {apiSync === 'error' ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
          {t.sync_error}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* Columna principal: grid de mes */}
          <Card
            padding="none"
            radius="lg"
            className="min-w-0 overflow-hidden border-[color:var(--color-card-border)]"
          >
            {apiSync === 'loading' ? (
              <div className="px-6 py-24 text-center text-xs text-[color:var(--color-text-muted)]">
                {t.sync_loading}
              </div>
            ) : (
              <MonthGrid grid={monthGrid} onSelectDay={onSelectDay} onExpandDay={onExpandDay} />
            )}
          </Card>

          {/* Columna derecha: detalle del día */}
          <aside className="flex min-w-0 flex-col gap-4">
            <DayDetail detail={dayDetail} loading={dayLoading} onOpenSession={onOpenSession} />
          </aside>
        </div>
      )}

      <ApiSyncHint apiSync={apiSync} apiEventCount={apiEventCount} />
    </div>
  );
}

// ── Cabecera ────────────────────────────────────────────────────────────────────

const VIEW_TABS: CalendarViewTab[] = ['schedule', 'week', 'month'];

function CalendarHeader({
  selected,
  dateRangeLabel,
  activeTab,
  sportFilterLabel,
  creatingCalendar,
  onPrevCalendar,
  onNextCalendar,
  onChangeTab,
  onToggleSportFilter,
  onCreate,
  onCreateCalendar,
}: {
  selected: CalendarOption | null;
  dateRangeLabel: string;
  activeTab: CalendarViewTab;
  sportFilterLabel: string;
  creatingCalendar: boolean;
} & Pick<
  CalendarViewProps,
  | 'onPrevCalendar'
  | 'onNextCalendar'
  | 'onChangeTab'
  | 'onToggleSportFilter'
  | 'onCreate'
  | 'onCreateCalendar'
>) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const tabLabel: Record<CalendarViewTab, string> = {
    schedule: t.tab_schedule,
    week: t.tab_week,
    month: t.tab_month,
  };

  return (
    <header className="flex flex-wrap items-center gap-4">
      {/* Selector de temporada "‹ NOMBRE ›" */}
      <div
        className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)] py-1 pl-1 pr-1"
        role="group"
        aria-label={t.selector_group_label}
      >
        <Button
          eventId="planning.calendar.prev_calendar"
          variant="ghost"
          size="sm"
          aria-label={t.calendar_prev}
          onClick={() => onPrevCalendar()}
          className="size-7 rounded-[var(--radius-pill)] p-0"
        >
          <Icon name="chevron" size={16} className="rotate-180" />
        </Button>
        <span className="px-2 text-sm font-semibold uppercase tracking-wide text-[color:var(--color-text-strong)]">
          {selected?.name ?? t.no_calendar}
        </span>
        <Button
          eventId="planning.calendar.next_calendar"
          variant="ghost"
          size="sm"
          aria-label={t.calendar_next}
          onClick={() => onNextCalendar()}
          className="size-7 rounded-[var(--radius-pill)] p-0"
        >
          <Icon name="chevron" size={16} />
        </Button>
      </div>

      {/* Rango de fechas */}
      <Heading level={1} className="text-2xl" size="2xl">
        {dateRangeLabel}
      </Heading>

      {/* Tabs de vista + filtro de deporte */}
      <div className="ml-auto flex flex-wrap items-center gap-3">
        <div
          className="inline-flex items-center gap-1 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] p-1"
          role="tablist"
          aria-label={t.view_tabs_label}
        >
          {VIEW_TABS.map((tab) => {
            const active = tab === activeTab;
            return (
              <Button
                key={tab}
                eventId="planning.calendar.change_tab"
                eventProps={{ tab }}
                variant="ghost"
                size="sm"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(tab)}
                className={
                  active
                    ? 'gap-1.5 rounded-[var(--radius-md)] border border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)] text-[color:var(--color-text-strong)]'
                    : 'gap-1.5 rounded-[var(--radius-md)] text-[color:var(--color-text-muted)]'
                }
              >
                <Icon name={TAB_ICON[tab]} size={16} />
                {tabLabel[tab]}
              </Button>
            );
          })}
        </div>

        <Button
          eventId="planning.calendar.toggle_sport_filter"
          variant="ghost"
          size="sm"
          onClick={() => onToggleSportFilter()}
          className="gap-1.5 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]"
        >
          <Icon name="filter" size={16} />
          {sportFilterLabel}
          <Icon name="chevron" size={14} className="rotate-90 opacity-60" />
        </Button>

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
        <Button
          eventId="planning.calendar.create"
          variant="primary"
          size="sm"
          onClick={() => onCreate()}
        >
          {t.new_session}
        </Button>
      </div>
    </header>
  );
}

const TAB_ICON: Record<CalendarViewTab, string> = {
  schedule: 'sliders',
  week: 'square',
  month: 'calendar-check',
};

// ── Grid de mes ───────────────────────────────────────────────────────────────

function MonthGrid({
  grid,
  onSelectDay,
  onExpandDay,
}: {
  grid: CalendarViewProps['monthGrid'];
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
}) {
  return (
    // Full-width y responsive dentro: la cuadrícula mensual de 7 días es contenido
    // ancho irreducible; en móvil no se recorta (antes el overflow-hidden de la Card
    // cortaba los chips en silencio), sino que scrollea DENTRO de su propio contenedor
    // con un ancho mínimo legible (~91px/celda). Desde ≥40rem cabe sin scroll.
    <div className="overflow-x-auto">
      <div className="flex min-w-[40rem] flex-col">
        {/* Cabecera de días de la semana */}
        <div className="grid grid-cols-7 border-b border-[color:var(--color-border-soft)] px-2 py-3">
          {grid.weekdayLabels.map((label, i) => (
            <Text
              key={`${label}-${i}`}
              tone="faint"
              className="text-center text-2xs uppercase tracking-widest"
            >
              {label}
            </Text>
          ))}
        </div>

        {/* Filas de semanas */}
        <div className="flex flex-col">
          {grid.weeks.map((week, w) => (
            <div key={week[0]?.dateISO ?? `week-${w}`} className="grid grid-cols-7">
              {week.map((cell) => (
                <DayCell
                  key={cell.dateISO}
                  cell={cell}
                  onSelectDay={onSelectDay}
                  onExpandDay={onExpandDay}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DayCell({
  cell,
  onSelectDay,
  onExpandDay,
}: {
  cell: CalendarDayCell;
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  return (
    <div
      data-component-id="CMP-R011.C001-CAL-DayCell"
      data-selected={cell.isSelected}
      className={[
        'flex min-h-[131px] flex-col gap-1.5 border-r border-b border-[color:var(--color-border-soft)] p-3.5 last:border-r-0',
        cell.inCurrentMonth
          ? 'bg-[color:var(--color-surface)]'
          : 'bg-[color:var(--color-surface-muted)]/40',
        cell.isSelected ? 'outline-2 -outline-offset-2 outline-[color:var(--color-primary)]' : '',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={() => onSelectDay(cell.dateISO)}
        className="flex items-center gap-1.5 self-start rounded-[var(--radius-pill)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
      >
        <span
          className={[
            'inline-flex size-6 items-center justify-center rounded-[var(--radius-pill)] text-sm font-semibold',
            cell.isToday
              ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
              : cell.inCurrentMonth
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-text-faint)]',
          ].join(' ')}
        >
          {cell.dayNumber}
        </span>
      </button>

      <div className="flex min-w-0 flex-col gap-1">
        {cell.chips.map((chip) => (
          <SessionChip key={chip.eventId} chip={chip} onClick={() => onSelectDay(cell.dateISO)} />
        ))}
      </div>

      {cell.overflowCount > 0 && (
        <Button
          eventId="planning.calendar.expand_day"
          eventProps={{ dateISO: cell.dateISO }}
          variant="ghost"
          size="sm"
          onClick={() => onExpandDay(cell.dateISO)}
          className="mt-auto justify-between gap-1 self-stretch rounded-[var(--radius-md)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-2xs text-[color:var(--color-text-muted)]"
        >
          {cell.overflowCount === 1
            ? `+${cell.overflowCount} ${t.session_one}`
            : `+${cell.overflowCount} ${t.session_other}`}
          <span
            aria-hidden
            className="inline-flex size-5 items-center justify-center rounded-[var(--radius-pill)] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]"
          >
            <Icon name="chevron" size={12} />
          </span>
        </Button>
      )}
    </div>
  );
}

function SessionChip({ chip, onClick }: { chip: CalendarDayChip; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-0 items-center gap-2 rounded-[var(--radius-md)] text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]"
    >
      {chip.sport && (
        <span
          aria-hidden
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-white"
          style={{ backgroundColor: `var(--color-sport-${chip.sport})` }}
        >
          <SportGlyph name={chip.sport} size={16} />
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <Text className="truncate text-2xs font-semibold text-[color:var(--color-text-strong)]">
          {chip.primaryLabel}
        </Text>
        {chip.secondaryLabel && (
          <Text tone="faint" className="truncate text-3xs">
            {chip.secondaryLabel}
          </Text>
        )}
      </span>
    </button>
  );
}

// ── Sidebar de detalle del día ───────────────────────────────────────────────────

function DayDetail({
  detail,
  loading,
  onOpenSession,
}: {
  detail: CalendarDayDetailVM | null;
  loading: boolean;
  onOpenSession: (sessionId: string) => void;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  if (loading || !detail) {
    return (
      <Card padding="lg" radius="lg" className="border-[color:var(--color-card-border)]">
        <Text tone="muted" className="text-sm">
          {loading ? t.day_loading : t.day_empty}
        </Text>
      </Card>
    );
  }

  return (
    <>
      <Card
        padding="none"
        radius="lg"
        className="gap-0 border-[color:var(--color-card-border)] p-[18px]"
      >
        {/* Cabecera del día */}
        <div className="flex items-start gap-3">
          <span className="inline-flex size-[42px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] text-lg font-bold text-[color:var(--color-on-primary)]">
            {detail.header.dayNumber}
          </span>
          <div className="flex min-w-0 flex-col">
            <Text tone="faint" className="text-2xs uppercase tracking-widest">
              {detail.header.weekdayLabel}
            </Text>
            <Text className="text-sm font-semibold text-[color:var(--color-text-strong)]">
              {detail.header.longDateLabel}
            </Text>
          </div>
          <Pill variant="solid" tone={LOAD_TONE[detail.header.loadLevel]} className="ml-auto">
            {t.load_prefix} {t[`load_${detail.header.loadLevel}`]}
          </Pill>
        </div>

        {/* SESIONES */}
        <div className="mt-4 border-t border-[color:var(--color-border-soft)] pt-4">
          <Text tone="faint" className="text-2xs uppercase tracking-widest">
            {t.day_sessions}
          </Text>
          <div className="mt-2 flex flex-col">
            {detail.sessions.length === 0 ? (
              <Text tone="muted" className="py-2 text-xs">
                {t.day_no_sessions}
              </Text>
            ) : (
              detail.sessions.map((s) => (
                <SessionRow key={s.sessionId} session={s} onOpen={onOpenSession} />
              ))
            )}
          </div>
        </div>

        {/* KPIs del día */}
        <div className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4 border-t border-[color:var(--color-border-soft)] pt-4">
          {detail.kpis.map((kpi) => (
            <div key={kpi.label} className="flex flex-col gap-0.5">
              <Text className="text-base font-bold text-[color:var(--color-text-strong)]">
                {kpi.value}
              </Text>
              <Text tone="faint" className="text-2xs uppercase tracking-widest">
                {kpi.label}
              </Text>
            </div>
          ))}
        </div>

        {/* TIEMPO EN ZONAS */}
        <div className="mt-4 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="flex items-center justify-between">
            <Text tone="faint" className="text-2xs uppercase tracking-widest">
              {t.day_zones}
            </Text>
            <Text tone="muted" className="text-2xs">
              {detail.zonesTotalLabel}
            </Text>
          </div>
          <div className="mt-2 flex h-[9px] gap-[3px] overflow-hidden rounded-[var(--radius-pill)]">
            {detail.zones.map((z) => (
              <span
                key={z.label}
                className="h-full rounded-[var(--radius-sm)]"
                style={{
                  width: `${z.percent}%`,
                  backgroundColor: `var(${z.colorVar})`,
                }}
                title={`${z.label} · ${z.minutes} min`}
              />
            ))}
          </div>
          <div className="mt-1.5 flex justify-between">
            {detail.zones.map((z) => (
              <Text key={z.label} tone="faint" className="text-3xs">
                {z.label}
              </Text>
            ))}
          </div>
        </div>
      </Card>

      {/* ESTADO DE FORMA */}
      <Card padding="lg" radius="lg" className="gap-3 border-[color:var(--color-card-border)]">
        <div className="flex items-center justify-between">
          <Text tone="faint" className="text-2xs uppercase tracking-widest">
            {t.day_form}
          </Text>
          <Text tone="muted" className="text-2xs">
            {detail.form.statusLabel}
          </Text>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[color:var(--color-border-soft)]">
          <FormStat value={detail.form.fitness} label={t.form_fitness} />
          <FormStat value={detail.form.fatigue} label={t.form_fatigue} className="pl-3" />
          <FormStat value={detail.form.freshness} label={t.form_freshness} className="pl-3" />
        </div>
      </Card>

      {/* RESUMEN · SEMANA N */}
      <div className="flex flex-col gap-3">
        <Text tone="faint" align="center" className="text-2xs uppercase tracking-widest">
          {detail.weekTitle}
        </Text>
        <div className="grid grid-cols-2 gap-3">
          {detail.weekStats.map((stat) => (
            <Card
              key={stat.label}
              padding="lg"
              radius="lg"
              className="items-center gap-1 border-[color:var(--color-card-border)]"
            >
              <Icon name={stat.icon} size={18} className="text-[color:var(--color-text-muted)]" />
              <Text tone="muted" className="text-2xs uppercase tracking-widest">
                {stat.label}
              </Text>
              <Text className="text-lg font-bold text-[color:var(--color-text-strong)]">
                {stat.value}
              </Text>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}

function SessionRow({
  session,
  onOpen,
}: {
  session: CalendarDaySessionVM;
  onOpen: (sessionId: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(session.sessionId)}
      className="flex items-center gap-3 rounded-[var(--radius-md)] py-2 text-left transition-colors hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]"
    >
      <span
        aria-hidden
        className="inline-flex size-[38px] shrink-0 items-center justify-center rounded-[var(--radius-md)] text-white"
        style={{ backgroundColor: `var(--color-sport-${session.sport})` }}
      >
        <SportGlyph name={session.sport} size={19} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <Text className="truncate text-sm font-semibold text-[color:var(--color-text-strong)]">
          {session.title}
        </Text>
        <Text tone="faint" className="truncate text-2xs">
          {session.metaLabel}
        </Text>
      </span>
      <Text tone="muted" className="shrink-0 text-2xs tabular-nums">
        {session.timeLabel}
      </Text>
    </button>
  );
}

function FormStat({
  value,
  label,
  className,
}: {
  value: number;
  label: string;
  className?: string;
}) {
  return (
    <div className={['flex flex-col gap-0.5', className ?? ''].join(' ')}>
      <Text className="text-lg font-bold text-[color:var(--color-text-strong)]">{value}</Text>
      <Text tone="faint" className="text-2xs uppercase tracking-widest">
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
