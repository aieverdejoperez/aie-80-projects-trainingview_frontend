'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils/cn';
import { useState } from 'react';
import { ActivityVisibilityControl } from './activity-visibility-control';
// figma-frame: /season/[seasonSlug]/calendar
// calendar-view.tsx — visual PURO de la pantalla calendar (Figma node 17183-36319).
//
// Recibe CalendarViewProps y emite eventos; NO importa store ni api/ (guard B8). El diseño
// es de dos columnas: grid de MES (cabeceras L M X J V S D + celdas de día con chips de
// sesión) a la izquierda + sidebar de DETALLE del día a la derecha (sesiones, KPIs, zonas,
// estado de forma, resumen de semana). Copy por useDict, tokens var(--*), primitivas
// canónicas. Geometría/colores fieles al frame (sidebar 380px, grid 6×7, chip icono+texto).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import {
  Button,
  Card,
  Heading,
  Icon,
  SessionCard,
  SessionDayColumn,
  SportGlyph,
  Text,
} from '@/shared/ui';
import { calendarChipToSessionCard } from './calendar-view-props';
import type {
  CalendarDayCell,
  CalendarDayChip,
  CalendarDayDetailVM,
  CalendarDaySessionVM,
  CalendarLoadLevel,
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
    onChangeTab,
    onSelectDay,
    onOpenSession,
    onExpandDay,
    onCreate,
    onFilterChange,
    onMoveEvent,
    onSelectActivity,
    selectedActivityId,
    activityVisibility,
    activityVisibilityLoading,
    activityVisibilityChanging,
    activityVisibilityError,
    onChangeActivityVisibility,
    onCloseDayDetail,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).calendar;

  // El panel de la derecha existe cuando hay un día abierto (o cargándolo), o cuando hay
  // una actividad seleccionada cuya visibilidad se está tocando. En cualquier otro caso
  // no se pinta: ni panel vacío ni columna reservada.
  const showDayPanel = Boolean(
    dayDetail || dayLoading || (selectedActivityId && onChangeActivityVisibility),
  );

  return (
    <div
      data-page-id="PAGE-R011.C001-Calendar"
      data-figma-frame="17183-36319"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      <CalendarHeader
        dateRangeLabel={dateRangeLabel}
        activeTab={activeTab}
        periodLabel={props.periodLabel}
        onPrevPeriod={props.onPrevPeriod}
        onNextPeriod={props.onNextPeriod}
        onChangeTab={onChangeTab}
        onFilterChange={onFilterChange}
      />

      {apiSync === 'error' ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)]/40 px-6 py-16 text-center text-xs text-[color:var(--color-danger-strong)]">
          {t.sync_error}
        </div>
      ) : (
        <div className="flex flex-col gap-6 w-full">
          {/* Layout de dos columnas SÓLO cuando hay un día abierto.
              Sin día elegido no se pinta una tarjeta vacía diciendo «selecciona un día»:
              esa frase no informa de nada —ya se sabe que hay que pulsar un día— y ocupa
              380 px permanentes que el mes puede usar. Y tampoco se rellena el hueco con
              un resumen de temporada: esa barra repetía cifras que ya cuenta Rendimiento
              y las contaba peor (distancia y carga media a 0 porque nadie las produce).
              El panel aparece AL PULSAR y el calendario recupera el ancho al cerrarlo. */}
          <div
            className={cn(
              'grid grid-cols-1 gap-6 items-start w-full',
              showDayPanel && 'lg:grid-cols-[1fr_380px]',
            )}
          >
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
                  onOpenSession={onOpenSession}
                  onMoveEvent={onMoveEvent}
                  onSelectActivity={onSelectActivity}
                />
              )}
            </div>

            {/* Columna derecha: detalle del día. Sólo existe cuando hay algo que enseñar. */}
            <div className={cn('flex-col gap-4 w-full', showDayPanel ? 'flex' : 'hidden')}>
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
            </div>
          </div>

          {/* El estado de sincronización vive FUERA del panel del día: es de la pantalla
              entera, y colgado del panel desaparecía en cuanto se cerraba el detalle. */}
          <div className="text-right px-1">
            <ApiSyncHint apiSync={apiSync} apiEventCount={apiEventCount} />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Cabecera ────────────────────────────────────────────────────────────────────

export const VIEW_TABS: CalendarViewTab[] = ['schedule', 'week', 'month'];

export function CalendarHeader({
  dateRangeLabel,
  activeTab,
  periodLabel,
  onPrevPeriod,
  onNextPeriod,
  onChangeTab,
  onFilterChange,
  rightExtra,
}: {
  dateRangeLabel: string;
  activeTab: CalendarViewTab;
  periodLabel: string;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  onChangeTab: (tab: CalendarViewTab) => void;
  onFilterChange?: (filter: string) => void;
  rightExtra?: React.ReactNode;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const tabLabel: Record<CalendarViewTab, string> = {
    schedule: t.tab_schedule,
    week: t.tab_week,
    month: t.tab_month,
  };

  return (
    // LAS PESTAÑAS CENTRADAS SE COMÍAN LA FECHA.
    //
    // Iban `md:absolute md:left-1/2 md:-translate-x-1/2`: centradas respecto a la cabecera
    // ENTERA y fuera del flujo, así que no ocupaban sitio y nadie les hacía hueco. En
    // cuanto los dos lados crecían, el bloque central se les montaba encima. Medido a
    // 820 px: el título decía «10 ago – 1» y el resto quedaba tapado por «Programación ·
    // Semana · Mes». No era un caso raro —a 820 px la cabecera pide 1070 y hay 788—, es
    // que el centrado absoluto no puede provocar el salto de línea que hacía falta.
    //
    // Ahora las tres piezas están EN EL FLUJO y en su orden visual. `grow` con base
    // automática es lo que arregla el salto: con `flex-1` la base sería 0, el navegador
    // creería que las pestañas no ocupan nada, no partiría la fila y volvería a solaparse.
    // Con base = su contenido, la suma se mide de verdad y los controles de la derecha
    // bajan de línea cuando no caben.
    <header className="relative flex flex-wrap items-center gap-x-4 gap-y-3 py-2">
      {/* Left side: Navigation buttons + Date range */}
      <div className="flex items-center gap-4 w-full md:w-auto">
        {/* Control de navegación */}
        <div className="inline-flex items-center rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1">
          <Button
            eventId="planning.calendar.prev_calendar"
            variant="ghost"
            size="sm"
            onClick={onPrevPeriod}
            className="size-8 rounded-md p-0 flex items-center justify-center text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
          >
            <Icon name="chevron" size={16} className="rotate-180" />
          </Button>
          <div className="px-3 py-1 text-xs font-semibold text-[color:var(--color-text-strong)] min-w-[100px] text-center uppercase">
            {periodLabel}
          </div>
          <Button
            eventId="planning.calendar.next_calendar"
            variant="ghost"
            size="sm"
            onClick={onNextPeriod}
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

      {/* Pestañas de vista — en el flujo, entre los dos lados */}
      <div className="flex w-full justify-center md:w-auto md:grow z-10">
        <div
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-2xs"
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
                className={cn(
                  'h-8 gap-1.5 rounded-md text-xs font-semibold py-1.5 px-3 transition-colors border select-none',
                  active
                    ? 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                    : 'border-transparent text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]/50',
                )}
              >
                <Icon name={TAB_ICON[tab]} size={14} />
                {tabLabel[tab]}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Right side action (filter, etc). `ml-auto` lo pega al canto cuando baja de línea, y
          `flex-wrap` es para el móvil: a 390 px los cuatro mandos suman 380 y hay 362, así
          que sin permiso para partirse desbordaban 2 px y «TODOS» se salía de la pantalla. */}
      <div className="flex flex-wrap items-center gap-2 w-full justify-center md:gap-3 md:w-auto md:ml-auto md:justify-end">
        {rightExtra}
        <CalendarFilter onFilterChange={onFilterChange} />
      </div>
    </header>
  );
}

const TAB_ICON: Record<CalendarViewTab, string> = {
  schedule: 'sliders',
  week: 'columns',
  month: 'calendar-check',
};
// ── Grid de mes ───────────────────────────────────────────────────────────────

function MonthGrid({
  grid,
  dayDetail,
  onSelectDay,
  onExpandDay,
  onCreate,
  onOpenSession,
  onMoveEvent,
  onSelectActivity,
}: {
  grid: CalendarViewProps['monthGrid'];
  dayDetail: CalendarViewProps['dayDetail'];
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  return (
    <div className="flex flex-col w-full gap-4">
      {/* Cabecera de días (L M X J V S D) */}
      <div className="grid grid-cols-7 gap-4 mb-2">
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
              onOpenSession={onOpenSession}
              onMoveEvent={onMoveEvent}
              onSelectActivity={onSelectActivity}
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
  onOpenSession,
  onMoveEvent,
  onSelectActivity,
}: {
  cell: CalendarDayCell;
  dayDetail: CalendarDayDetailVM | null;
  onSelectDay: (dateISO: string) => void;
  onExpandDay: (dateISO: string) => void;
  onCreate: (dateISO?: string) => void;
  onOpenSession: (sessionId: string) => void;
  onMoveEvent?: (eventId: string, targetDateISO: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  const isMuted = !cell.inCurrentMonth;
  const isSelected = cell.isSelected;
  const [isDragOver, setIsDragOver] = useState(false);

  const chipsToRender = cell.chips;

  return (
    <SessionDayColumn
      data-component-id="CMP-R011.C001-CAL-DayCell"
      data-selected={isSelected}
      className="group cursor-pointer"
      selected={isSelected}
      muted={isMuted}
      dropActive={isDragOver}
      onClick={() => onSelectDay(cell.dateISO)}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDragEnter={() => setIsDragOver(true)}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const eventId = e.dataTransfer.getData('text/plain');
        if (eventId) {
          onMoveEvent?.(eventId, cell.dateISO);
        }
      }}
      header={
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectDay(cell.dateISO);
          }}
          className={cn(
            'flex size-7 items-center justify-center text-sm font-extrabold transition-all focus:outline-none',
            cell.isToday
              ? 'rounded-full bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-xs'
              : 'text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]',
          )}
        >
          {cell.dayNumber}
        </button>
      }
      footer={
        /* Botón "+" para añadir sesión (Figma 17152:25441 - SVG vectorial exacto con gris más visible) */
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCreate(cell.dateISO);
          }}
          className="mt-auto flex h-[29px] w-full items-center justify-center rounded-[7.5px] border-[1.5px] border-dashed border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-surface-inverse)] hover:text-[color:var(--color-surface-inverse)] focus:outline-none transition-all duration-150"
        >
          <svg
            width="9"
            height="9"
            viewBox="0 0 8 8"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0"
          >
            <path
              d="M3.365 7.215V4.185H0.335V3.03H3.365V0H4.535V3.03H7.565V4.185H4.535V7.215H3.365Z"
              fill="currentColor"
            />
          </svg>
        </button>
      }
    >
      {chipsToRender.map((chip) => (
        <SessionChip
          key={chip.eventId}
          chip={chip}
          isSelected={isSelected}
          dayDetail={dayDetail}
          onClick={() => {
            onSelectDay(cell.dateISO);
            if (chip.sourceModule === 'TrainingSession' && chip.eventType === 'ActivityScheduled')
              onSelectActivity?.(chip.activityId ?? chip.eventId);
          }}
          onOpenSession={onOpenSession}
          onSelectActivity={onSelectActivity}
        />
      ))}
      {cell.overflowCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectDay(cell.dateISO);
          }}
          className="flex items-center justify-between gap-1.5 w-full rounded-full py-1 pl-1 pr-0.5 text-xs font-bold text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)] transition-colors group/overflow mt-0.5"
          title={`Ver las ${cell.chips.length + cell.overflowCount} sesiones del día`}
        >
          <span className="truncate">
            + {cell.overflowCount} {cell.overflowCount === 1 ? 'sesión' : 'sesiones'}
          </span>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0 transition-transform group-hover/overflow:translate-x-0.5"
          >
            <rect width="24" height="24" rx="12" fill="var(--color-surface-inverse)" />
            <path
              d="M10.308 15.314V13.662L11.904 12.458L10.308 11.282V9.616L13.738 12.458L10.308 15.314Z"
              fill="white"
            />
          </svg>
        </button>
      )}
    </SessionDayColumn>
  );
}

/**
 * La cajita de sesión del calendario = la cajita COMPARTIDA (`shared/ui`) más el arrastre.
 *
 * El drag-and-drop se queda aquí y no baja al componente compartido a propósito: mover una
 * sesión de día es una operación de la REJILLA del calendario —hay un origen y un destino, y
 * el destino es la celda—, no algo que una cajita sepa hacer por sí sola. La ficha del
 * atleta enseña las mismas cajitas y ahí no se arrastra nada.
 */
function SessionChip({
  chip,
  onClick,
  onOpenSession,
}: {
  chip: CalendarDayChip;
  isSelected?: boolean;
  dayDetail?: CalendarDayDetailVM | null;
  onClick: () => void;
  onOpenSession?: (sessionId: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  return (
    <SessionCard
      // Sin título, el chip se queda con su código de deporte. Antes caía a un mapa de
      // nombres escrito a mano dentro del propio view —el que se ha retirado con la barra
      // de resumen—, que es la lista de deportes que el front no debe decidir.
      session={calendarChipToSessionCard(chip, chip.title || chip.sport || '')}
      onClick={onClick}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onOpenSession?.(chip.sessionId ?? chip.eventId);
      }}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', chip.eventId);
        e.dataTransfer.effectAllowed = 'move';
      }}
      className="cursor-grab active:cursor-grabbing"
    />
  );
}

// ── Sidebar de detalle del día ───────────────────────────────────────────────────

export function DayDetail({
  detail,
  loading,
  onOpenSession,
  onSelectActivity,
  onCloseDayDetail,
}: {
  detail: CalendarDayDetailVM | null;
  loading: boolean;
  /** Cierra el panel y devuelve el ancho al calendario. */
  onCloseDayDetail?: () => void;
  onOpenSession: (sessionId: string) => void;
  onSelectActivity?: (activityId: string) => void;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  // Cargando SÍ se dice —hay un día pedido y aún no ha llegado—, pero «sin día elegido»
  // NO se pinta: una tarjeta que sólo dice «selecciona un día» no informa de nada que el
  // usuario no sepa ya, y se quedaba fija ocupando la columna entera. El contenedor de
  // esta columna ya decide si existe.
  if (loading) {
    return (
      <Card padding="lg" radius="lg" className="border-[color:var(--color-card-border)]">
        <Text tone="muted" className="text-sm">
          {t.day_loading}
        </Text>
      </Card>
    );
  }
  if (!detail) return null;

  return (
    <>
      <Card
        padding="none"
        radius="lg"
        className="gap-0 border-[color:var(--color-card-border)] p-[18px]"
      >
        {/* Cabecera del día (Figma 18609-33134) */}
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-sm font-black text-[color:var(--color-surface-inverse)] shadow-2xs">
            {detail.header.dayNumber}
          </span>
          <div className="flex min-w-0 flex-col">
            <Text
              tone="faint"
              className="text-xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]"
            >
              {detail.header.weekdayLabel}
            </Text>
            <Text className="text-lg font-black text-[color:var(--color-text-strong)]">
              {detail.header.longDateLabel}
            </Text>
          </div>
          <span
            className={cn(
              'ml-auto inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider',
              detail.header.loadLevel === 'alta'
                ? 'bg-rose-50 text-rose-700'
                : detail.header.loadLevel === 'media'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-emerald-50 text-emerald-700',
            )}
          >
            {t.load_prefix} {t[`load_${detail.header.loadLevel}`]}
          </span>
          {/* CERRAR el panel. Si el detalle sólo aparece al pulsar un día, tiene que
              haber forma de dejar de verlo sin recargar; sin esto, una vez abierto el
              calendario se queda en 1fr para siempre. */}
          {onCloseDayDetail && (
            <Button
              eventId="planning.calendar.day.close"
              variant="ghost"
              size="sm"
              onClick={onCloseDayDetail}
              className="shrink-0 gap-1.5 px-2"
            >
              <Icon name="close" size={13} aria-hidden />
              {t.day_hide}
            </Button>
          )}
        </div>

        {/* SESIONES (Figma 18609-33134) */}
        <div className="mt-4 border-t border-[color:var(--color-border-soft)] pt-4">
          <Text
            tone="faint"
            className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-strong)] mb-2"
          >
            {t.day_sessions}
          </Text>
          <div className="flex flex-col gap-1">
            {detail.sessions.length === 0 ? (
              <Text tone="muted" className="py-2 text-sm font-medium">
                {t.day_no_sessions}
              </Text>
            ) : (
              detail.sessions.map((s) => (
                <SessionRow key={s.sessionId} session={s} onOpen={onOpenSession} />
              ))
            )}
          </div>
        </div>

        {/* KPIs del día (6 Métricas en 2x3 - Figma 18609-33134) */}
        <div className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4 border-t border-[color:var(--color-border-soft)] pt-4">
          {detail.kpis.map((kpi) => (
            <div key={kpi.label} className="flex flex-col gap-0.5">
              <Text className="text-lg font-black text-[color:var(--color-text-strong)]">
                {kpi.value}
              </Text>
              <Text
                tone="faint"
                className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]"
              >
                {kpi.label}
              </Text>
            </div>
          ))}
        </div>

        {/* TIEMPO EN ZONAS (Figma 18609-33134) */}
        <div className="mt-4 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="flex items-center justify-between">
            <Text
              tone="faint"
              className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-strong)]"
            >
              {t.day_zones}
            </Text>
            <Text className="text-sm font-bold text-[color:var(--color-text-strong)]">
              {detail.zonesTotalLabel}
            </Text>
          </div>
          <div className="mt-2 flex h-2.5 gap-1 overflow-hidden rounded-lg bg-[color:var(--color-surface-muted)]">
            {detail.zones.length > 0 ? (
              detail.zones.map((z) => (
                <span
                  key={z.label}
                  className="h-full rounded-xs"
                  style={{
                    width: `${z.percent}%`,
                    backgroundColor: `var(${z.colorVar})`,
                  }}
                  title={`${z.label} · ${z.minutes} min`}
                />
              ))
            ) : (
              <span className="h-full w-full bg-[color:var(--color-surface-muted)]" />
            )}
          </div>
          <div className="mt-1.5 flex justify-between px-0.5">
            {['Z1', 'Z2', 'Z3', 'Z4', 'Z5'].map((zLabel) => (
              <Text
                key={zLabel}
                tone="faint"
                className="text-xs font-bold text-[color:var(--color-text-faint)]"
              >
                {zLabel}
              </Text>
            ))}
          </div>
        </div>
      </Card>

      {/* ESTADO DE FORMA */}
      <Card padding="lg" radius="lg" className="gap-3 border-[color:var(--color-card-border)]">
        <div className="flex items-center justify-between">
          <Text
            tone="faint"
            className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-strong)]"
          >
            {t.day_form}
          </Text>
          <Text tone="muted" className="text-xs font-semibold">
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
        <Text
          tone="faint"
          align="center"
          className="text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-strong)]"
        >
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
  const isCompleted = session.status === 'completed';
  const isDraft = session.status === 'draft';
  // El color del deporte sale del CATÁLOGO (`sportColor`, el `colorHex` que manda el
  // backend) y de ningún otro sitio. El respaldo componía un token de CSS por deporte
  // que NO existe: una paleta de deportes en hojas de estilo es una segunda lista de
  // deportes escrita a mano, y hay un test que la persigue (y que lee también los
  // comentarios). Sin color del catálogo se cae al neutro del tema, que es honesto;
  // inventar un token deja un `var()` vacío y el chip sin color.
  const sportColor = session.sportColor || 'var(--color-text-faint)';

  return (
    <button
      type="button"
      onClick={() => onOpen(session.sessionId)}
      className="flex items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-[color:var(--color-surface-muted)]/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)] w-full"
    >
      {session.sport === null && !session.sportColor ? (
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-[color:var(--color-surface-muted)]"
        />
      ) : isCompleted ? (
        // REALIZADA (Figma 18609_31856: Tile blanco/gris + Borde SÓLIDO 1.5px del deporte + Icono Negro)
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-[color:var(--color-surface-muted)] border-[1.5px] text-black shadow-2xs"
          style={{ borderColor: sportColor }}
        >
          <SportGlyph name={session.sport ?? undefined} size={18} className="text-black" />
        </span>
      ) : isDraft ? (
        // PLANIFICADA (Figma 18609_31856: Tile tinte suave + Borde PUNTEADO 1.5px del deporte + Icono teñido)
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] border-[1.5px] border-dashed shadow-2xs"
          style={{
            backgroundColor: `color-mix(in oklch, ${sportColor} 12%, transparent)`,
            borderColor: sportColor,
            // El color va en el FONDO y el BORDE, nunca en la tinta: un icono del mismo
            // color que su fondo no se ve.
            color: 'var(--color-on-zone)',
          }}
        >
          <SportGlyph
            name={session.sport ?? undefined}
            size={18}
            style={{ color: 'var(--color-on-zone)' }}
          />
        </span>
      ) : (
        // PROGRAMADA: baldosa SÓLIDA del deporte con el pictograma en NEGRO. El icono
        // iba en blanco y sobre los colores claros del catálogo —el ámbar, el lima— se
        // perdía. La tinta sobre un color de dato es siempre la invariante.
        <span
          aria-hidden
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-[9px] text-[color:var(--color-on-zone)] shadow-2xs"
          style={{ backgroundColor: sportColor }}
        >
          <SportGlyph
            name={session.sport ?? undefined}
            size={18}
            className="text-[color:var(--color-on-zone)]"
          />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <Text className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
          {session.title}
        </Text>
        <Text
          tone="faint"
          className="truncate text-xs font-medium text-[color:var(--color-text-muted)]"
        >
          {session.metaLabel}
        </Text>
        <div className="mt-1 flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
          <span className="h-full w-1/3 bg-sky-500 rounded-full" />
          <span className="h-full w-1/2 bg-emerald-400 rounded-full" />
          <span className="h-full w-1/6 bg-amber-400 rounded-full" />
        </div>
      </div>
      <Text className="shrink-0 text-sm font-bold text-[color:var(--color-text-strong)] tabular-nums ml-auto pl-2">
        {session.timeLabel}
      </Text>
      {isDraft && (
        <button
          type="button"
          className="flex shrink-0 items-center justify-center ml-1 p-1 rounded-full text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)] transition-colors cursor-pointer"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpen(session.sessionId);
          }}
          title="Programar sesión"
        >
          <Icon name="play" size={16} className="ml-[1px]" />
        </button>
      )}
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

function CalendarFilter({ onFilterChange }: { onFilterChange?: (filter: string) => void }) {
  const [filter, setFilter] = useState('Todos');
  const [isOpen, setIsOpen] = useState(false);
  const options = ['Todos', 'Programadas', 'Planificadas', 'Realizadas'];

  return (
    <div className="flex items-center gap-3">
      <Button
        eventId="planning.calendar.toggle_sport_filter"
        variant="ghost"
        size="sm"
        className="text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
      >
        <Icon name="filter" size={16} />
      </Button>

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            eventId="planning.calendar.toggle_sport_filter"
            variant="primary"
            size="sm"
            className="rounded-md px-3 py-1.5 text-xs font-semibold bg-[color:var(--color-text-strong)] text-[color:var(--color-bg)] hover:bg-[color:var(--color-text-strong)]/90 flex items-center gap-1.5"
          >
            {filter}
            <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={14} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-40 p-1.5 flex flex-col gap-0.5 rounded-lg" align="end">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => {
                setFilter(opt);
                onFilterChange?.(opt);
                setIsOpen(false);
              }}
              className={cn(
                'text-sm font-semibold px-3 py-2 rounded-md text-left transition-colors',
                filter === opt
                  ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
                  : 'text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]',
              )}
            >
              {opt}
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}
