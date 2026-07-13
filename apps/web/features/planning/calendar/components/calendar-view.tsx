'use client';

import { cn } from '@/lib/utils/cn';
// figma-frame: 17183-36319
// calendar-view.tsx — visual PURO de la pantalla calendar (Figma node 17183-36319).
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
  CalendarSeasonSummaryVM,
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
    dateRangeLabel,
    activeTab,
    monthGrid,
    dayDetail,
    dayLoading,
    apiSync,
    apiEventCount,
    seasonSummary,
    onChangeTab,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar"
      data-figma-frame="17183-36319"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      <CalendarHeader
        dateRangeLabel={dateRangeLabel}
        activeTab={activeTab}
        onChangeTab={onChangeTab}
      />

      {apiSync === 'error' ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
          {t.sync_error}
        </div>
      ) : (
        <div className="flex flex-col gap-6 w-full">
          {/* Barra de Resumen de Temporada */}
          <SeasonSummaryBar seasonSummary={seasonSummary} />

          {/* Layout de dos columnas: MonthGrid a la izquierda, DayDetail a la derecha */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start w-full">
            {/* Columna izquierda: Grid de mes */}
            <div className="flex flex-col gap-6 w-full">
              {apiSync === 'loading' ? (
                <div className="px-6 py-24 text-center text-xs text-[color:var(--color-text-muted)] bg-[color:var(--color-surface)] rounded-xl border border-[color:var(--color-card-border)]">
                  {t.sync_loading}
                </div>
              ) : (
                <MonthGrid
                  grid={monthGrid}
                  dayDetail={dayDetail}
                  onSelectDay={onSelectDay}
                  onExpandDay={onExpandDay}
                  onCreate={onCreate}
                />
              )}
            </div>

            {/* Columna derecha: Sidebar de detalle del día */}
            <div className="flex flex-col gap-4 w-full">
              <DayDetail detail={dayDetail} loading={dayLoading} onOpenSession={onOpenSession} />
              <div className="text-right px-1">
                <ApiSyncHint apiSync={apiSync} apiEventCount={apiEventCount} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Cabecera ────────────────────────────────────────────────────────────────────

const VIEW_TABS: CalendarViewTab[] = ['schedule', 'week', 'month'];

function CalendarHeader({
  dateRangeLabel,
  activeTab,
  onChangeTab,
}: {
  dateRangeLabel: string;
  activeTab: CalendarViewTab;
  onChangeTab: (tab: CalendarViewTab) => void;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const tabLabel: Record<CalendarViewTab, string> = {
    schedule: t.tab_schedule,
    week: t.tab_week,
    month: t.tab_month,
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 py-2">
      {/* Left side: Navigation buttons + Date range */}
      <div className="flex items-center gap-4">
        {/* Control de navegación */}
        <div className="inline-flex items-center rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1">
          <Button
            eventId="planning.calendar.prev_calendar"
            variant="ghost"
            size="sm"
            className="size-8 rounded-md p-0 flex items-center justify-center text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
          >
            <Icon name="chevron" size={16} className="rotate-180" />
          </Button>
          <Button
            eventId="planning.calendar.select_day"
            variant="ghost"
            size="sm"
            className="px-3 py-1 text-xs font-semibold rounded-md text-[color:var(--color-text-strong)]"
          >
            Hoy
          </Button>
          <Button
            eventId="planning.calendar.next_calendar"
            variant="ghost"
            size="sm"
            className="size-8 rounded-md p-0 flex items-center justify-center text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
          >
            <Icon name="chevron" size={16} />
          </Button>
        </div>

        {/* Rango de fechas */}
        <Heading
          level={1}
          className="text-xl font-extrabold text-[color:var(--color-text-strong)]"
          size="xl"
        >
          {dateRangeLabel}
        </Heading>
      </div>

      {/* Right side: Tabs */}
      <div
        className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1"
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
                  ? 'gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] font-semibold text-xs py-1.5 px-3'
                  : 'gap-1.5 rounded-md text-[color:var(--color-text-faint)] text-xs py-1.5 px-3 hover:text-[color:var(--color-text-strong)]'
              }
            >
              <Icon name={TAB_ICON[tab]} size={14} />
              {tabLabel[tab]}
            </Button>
          );
        })}
      </div>
    </header>
  );
}

const TAB_ICON: Record<CalendarViewTab, string> = {
  schedule: 'sliders',
  week: 'square',
  month: 'calendar-check',
};

// ── Resumen de temporada ─────────────────────────────────────────────────────────

function getSportName(sport: string | null): string {
  if (!sport) return '';
  const names: Record<string, string> = {
    running: 'Running',
    cycling: 'Ciclismo',
    swimming: 'Natación',
    strength: 'Fuerza',
    trail: 'Trail',
    triathlon: 'Triatlón',
    yoga: 'Yoga',
    climbing: 'Escalada',
  };
  return names[sport] || sport;
}

function SeasonSummaryBar({ seasonSummary }: { seasonSummary: CalendarSeasonSummaryVM }) {
  return (
    <Card
      padding="lg"
      radius="lg"
      className="border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] flex flex-wrap items-center justify-between gap-6 shadow-sm"
    >
      {/* Left side: title */}
      <div className="flex flex-col gap-0.5">
        <Heading
          level={2}
          className="text-base font-bold text-[color:var(--color-text-strong)]"
          size="sm"
        >
          Resumen de temporada
        </Heading>
        <span className="text-xs text-[color:var(--color-text-faint)]">
          {seasonSummary.totalSessions > 0
            ? '4 semanas · bloque de carga'
            : 'Sin sesiones en este periodo'}
        </span>
      </div>

      {/* Center: metrics */}
      <div className="flex flex-wrap items-center gap-8 md:gap-12">
        <div className="flex flex-col gap-0.5">
          <span className="text-3xs font-bold text-[color:var(--color-label)] uppercase tracking-wider">
            Volumen
          </span>
          <span className="text-lg font-extrabold text-[color:var(--color-text-strong)]">
            {seasonSummary.volumeHours}h {seasonSummary.volumeMinutes}m
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-3xs font-bold text-[color:var(--color-label)] uppercase tracking-wider">
            Distancia
          </span>
          <span className="text-lg font-extrabold text-[color:var(--color-text-strong)]">
            {seasonSummary.totalDistanceKm.toLocaleString('es-ES')} km
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-3xs font-bold text-[color:var(--color-label)] uppercase tracking-wider">
            Sesiones
          </span>
          <span className="text-lg font-extrabold text-[color:var(--color-text-strong)]">
            {seasonSummary.totalSessions}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-3xs font-bold text-[color:var(--color-label)] uppercase tracking-wider">
            Carga Media
          </span>
          <span className="text-lg font-extrabold text-[color:var(--color-text-strong)]">
            {seasonSummary.averageLoad}
          </span>
        </div>
      </div>

      {/* Right side: sport distribution */}
      <div className="flex flex-col min-w-[220px] gap-2">
        <span className="text-3xs font-bold text-[color:var(--color-label)] uppercase tracking-wider">
          Distribución por deporte
        </span>
        {/* Stacked bar */}
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
          {seasonSummary.sports.map(({ sport, percent }) => (
            <div
              key={sport}
              style={{
                width: `${percent}%`,
                backgroundColor: `var(--color-sport-${sport})`,
              }}
            />
          ))}
        </div>
        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-3xs font-medium text-[color:var(--color-text-faint)]">
          {seasonSummary.sports.map(({ sport, percent }) => (
            <span key={sport} className="flex items-center gap-1">
              <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: `var(--color-sport-${sport})` }}
              />
              <span className="capitalize">{getSportName(sport)}</span>
              <span className="opacity-75">{Math.round(percent)}%</span>
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}

// ── Grid de mes ───────────────────────────────────────────────────────────────

function MonthGrid({
  grid,
  dayDetail,
  onSelectDay,
  onExpandDay,
  onCreate,
}: {
  grid: CalendarViewProps['monthGrid'];
  dayDetail: CalendarViewProps['dayDetail'];
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
}) {
  return (
    <div className="flex flex-col w-full gap-4">
      {/* Cabecera de días de la semana */}
      <div className="grid grid-cols-7 gap-4 px-1">
        {grid.weekdayLabels.map((label, i) => (
          <Text
            key={`${label}-${i}`}
            tone="faint"
            className="text-center text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
          >
            {label}
          </Text>
        ))}
      </div>

      {/* Grid de días (6 semanas) */}
      <div className="grid grid-cols-7 gap-4">
        {grid.weeks.flatMap((week) =>
          week.map((cell) => (
            <DayCell
              key={cell.dateISO}
              cell={cell}
              dayDetail={dayDetail}
              onSelectDay={onSelectDay}
              onExpandDay={onExpandDay}
              onCreate={onCreate}
            />
          )),
        )}
      </div>
    </div>
  );
}

function DayCell({
  cell,
  dayDetail,
  onSelectDay,
  onExpandDay,
  onCreate,
}: {
  cell: CalendarDayCell;
  dayDetail: CalendarDayDetailVM | null;
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
}) {
  const isMuted = !cell.inCurrentMonth;
  const isSelected = cell.isSelected;

  // If selected, we render the sessions from dayDetail if available, otherwise fallback to cell.chips
  const detailChips =
    isSelected && dayDetail?.sessions
      ? dayDetail.sessions.map((s) => ({
          eventId: s.sessionId,
          sport: s.sport,
          primaryLabel: s.metaLabel,
          secondaryLabel: s.timeLabel,
          title: s.title,
        }))
      : cell.chips;

  // Find primary sport session to render as a banner if selected
  const sportChips = detailChips.filter((c) => c.sport !== null);
  const mainSession = isSelected && sportChips.length > 0 ? sportChips[0] : null;
  const remainingChips = mainSession
    ? detailChips.filter((c) => c.eventId !== mainSession.eventId)
    : detailChips;

  return (
    <div
      data-component-id="CMP-R011.C001-CAL-DayCell"
      data-selected={isSelected}
      className={cn(
        'flex flex-col gap-3 rounded-xl p-4 min-h-[160px] bg-[color:var(--color-surface)] border shadow-sm transition-all duration-200',
        isSelected
          ? 'border-[color:var(--color-primary)] ring-2 ring-[color:var(--color-primary)]/30'
          : isMuted
            ? 'border-dashed border-[color:var(--color-border)] opacity-60 bg-[color:var(--color-surface-muted)]/30'
            : 'border-[color:var(--color-card-border)] hover:border-gray-300',
      )}
    >
      {/* Banner de sesión principal (si está seleccionado) */}
      {mainSession && (
        <button
          type="button"
          onClick={() => onSelectDay(cell.dateISO)}
          className="w-full text-left -mx-4 -mt-4 mb-2 px-4 py-2.5 rounded-t-xl text-white flex items-center gap-2 font-semibold text-xs transition-opacity hover:opacity-90"
          style={{ backgroundColor: `var(--color-sport-${mainSession.sport})` }}
        >
          <SportGlyph name={mainSession.sport!} size={16} className="text-white shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="text-[11px] font-bold leading-tight uppercase truncate">
              {mainSession.title || getSportName(mainSession.sport)}
            </span>
            <span className="text-[10px] opacity-90 leading-tight">{mainSession.primaryLabel}</span>
          </div>
        </button>
      )}

      {/* Cabecera del día (Número) */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => onSelectDay(cell.dateISO)}
          className={cn(
            'flex items-center justify-center size-7 rounded-full text-xs font-bold transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[color:var(--color-primary)]',
            cell.isToday
              ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
              : isMuted
                ? 'text-[color:var(--color-text-faint)]'
                : 'text-[color:var(--color-text-strong)]',
          )}
        >
          {cell.dayNumber}
        </button>
      </div>

      {/* Tabla de tiempo en zonas (si está seleccionado) */}
      {isSelected && dayDetail && (
        <div className="flex flex-col gap-1.5 my-1 bg-[color:var(--color-surface-muted)]/40 p-2.5 rounded-lg border border-[color:var(--color-card-border)] text-3xs">
          {dayDetail.zones.map((zone) => {
            const totalZoneMins = dayDetail.zones.reduce((sum, z) => sum + z.minutes, 0);
            const match = mainSession?.primaryLabel.match(/([\d.,]+)\s*km/);
            const distance = match && match[1] ? Number.parseFloat(match[1].replace(',', '.')) : 0;
            const zoneDistance = totalZoneMins > 0 ? (zone.minutes / totalZoneMins) * distance : 0;

            if (zone.minutes === 0) return null;

            return (
              <div key={zone.label} className="flex items-center justify-between text-2xs py-0.5">
                <span className="flex items-center gap-1 font-semibold text-[color:var(--color-text-strong)]">
                  <span
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: `var(${zone.colorVar})` }}
                  />
                  {zone.label}
                </span>
                <span className="text-[color:var(--color-text-muted)] font-medium">
                  {zone.minutes}'
                </span>
                <span className="font-semibold text-[color:var(--color-text-faint)]">
                  {zoneDistance > 0 ? `${zoneDistance.toFixed(1).replace('.', ',')} km` : '—'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Lista de chips de sesión */}
      <div className="flex flex-col gap-1.5">
        {remainingChips.map((chip) => (
          <SessionChip key={chip.eventId} chip={chip} onClick={() => onSelectDay(cell.dateISO)} />
        ))}
      </div>

      {/* Botón "+" para añadir sesión */}
      <button
        type="button"
        onClick={() => onCreate(cell.dateISO)}
        className="mt-auto flex items-center justify-center w-full py-2 border border-dashed border-[color:var(--color-border)] rounded-lg text-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]/25 hover:text-[color:var(--color-text-strong)] focus:outline-none transition-all duration-200"
      >
        <Icon name="plus" size={14} className="opacity-60" />
      </button>
    </div>
  );
}

function SessionChip({ chip, onClick }: { chip: CalendarDayChip; onClick: () => void }) {
  const isSport = chip.sport !== null;

  if (isSport) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left px-2.5 py-1.5 rounded-lg text-white flex items-center gap-2 transition-shadow hover:shadow-sm focus:outline-none"
        style={{ backgroundColor: `var(--color-sport-${chip.sport})` }}
      >
        <SportGlyph name={chip.sport!} size={16} className="text-white shrink-0" />
        <div className="flex flex-col min-w-0">
          <span className="text-[11px] font-bold leading-tight uppercase truncate">
            {chip.title || getSportName(chip.sport)}
          </span>
          <span className="text-[10px] opacity-90 leading-tight truncate">{chip.primaryLabel}</span>
        </div>
      </button>
    );
  }

  const isAlim = chip.block === 'alimentacion';
  const isPsic =
    chip.title?.toLowerCase().includes('psic') || chip.title?.toLowerCase().includes('fisi');
  const isRec =
    chip.title?.toLowerCase().includes('recov') || chip.title?.toLowerCase().includes('desca');

  let iconName = 'calendar';
  if (isAlim) iconName = 'apple';
  else if (isPsic) iconName = 'brain';
  else if (isRec) iconName = 'heart';

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left px-2.5 py-1.5 rounded-lg border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] flex items-center gap-2 transition-shadow hover:shadow-sm focus:outline-none"
    >
      <Icon name={iconName} size={14} className="text-[color:var(--color-text-faint)] shrink-0" />
      <div className="flex flex-col min-w-0">
        <span className="text-[11px] font-bold leading-tight truncate">
          {chip.title || 'Evento'}
        </span>
        <span className="text-[10px] text-[color:var(--color-text-faint)] leading-tight truncate">
          {chip.secondaryLabel || chip.primaryLabel}
        </span>
      </div>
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
