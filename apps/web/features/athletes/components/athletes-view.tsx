// figma-frame: /athletes
//
// Atletas · Todos — lista de trabajo del entrenador.
// Diseño de referencia: Figma 11562-1904.
//
// LA PREGUNTA QUE CONTESTA LA PANTALLA cambió, y con ella la forma:
//
// La versión anterior era un maestro-detalle: rejilla de tarjetas a la izquierda, ficha
// del elegido en una columna fija a la derecha. Dos problemas de fondo.
//
// 1. La ficha se abría LEJOS de la persona en la que acababas de pulsar —arriba del todo
//    y a 700 px— así que había que buscarla con la vista cada vez. Ahora la ficha se
//    despliega BAJO la fila: aparece donde está el dedo, empuja el resto hacia abajo y se
//    cierra volviendo a pulsar. Una abierta a la vez.
//
// 2. La columna derecha se gastaba en repetir lo que ya estabas mirando. Ahora contesta
//    otra pregunta, la que la lista NO puede contestar de un vistazo con 24 fichas
//    delante: «¿a quién le pasa algo hoy?». Es la lista de trabajo —sobrecarga, riesgo,
//    cumplimiento, sin plan, cuota vencida— derivada en `lib/athlete-attention.ts`, más
//    lo que entra por la puerta (solicitudes), lo que sale por caja (cobros) y los grupos
//    que gestionas. Pulsar un aviso despliega a esa persona en la lista de al lado.
//
// La rejilla de tarjetas pasa a ser una TABLA con cabecera de columnas: los rótulos
// («Carga 7 días», «Cumplimiento») se dicen una vez arriba y no 24 veces en cuerpo 9,
// que es lo que hacía que las cifras que importan no se vieran. Mismo lenguaje que la
// tabla de miembros del detalle de grupo.
//
// Y la tira de cuatro cifras de arriba desaparece: «En riesgo» y «Pendiente de pago» ya
// viven en la barra lateral, donde además se puede actuar sobre ellos. Un dato, un sitio.

'use client';

import { ATHLETES_DICTIONARIES, type AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { SessionCard, SessionDayColumn, Spinner, SportTile, Text } from '@/shared/ui';
import {
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Filter,
  Flag,
  LineChart,
  MessageCircle,
  Plus,
  Upload,
  UserPlus,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { AthleteWeek } from '../api/contracts/athlete-week.contract';
import type { AttentionItem, AttentionReason } from '../lib/athlete-attention';
import {
  HEALTH_COLOR,
  STATUS_PRESENTATION,
  complianceLevel,
  compliancePct,
  formatEur,
  formatLoadDeviation,
  formatNextSession,
  loadDeviationLevel,
} from '../lib/athlete-health';
import { AthleteAvatar } from './athlete-avatar';
import type { AthleteSort, AthletesViewProps, WeekRange } from './athletes-view-props';

type RosterDict = AthletesDict['roster'];
type DetailDict = AthletesDict['detail'];

const SORTS: AthleteSort[] = ['load', 'compliance', 'name', 'next'];

/** Iniciales de los días, de lunes a domingo. */
const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/**
 * Rejilla de la tabla, declarada UNA vez y compartida por la cabecera y todas las filas.
 * Es lo que mantiene las cifras en columna: si cada fila calculara su reparto, la de
 * abajo no estaría alineada con la de arriba y la tabla dejaría de ser tabla.
 */
const ROW_GRID = 'md:grid md:grid-cols-[minmax(0,1fr)_116px_116px_128px_112px_26px] md:gap-3';

function sortLabel(sort: AthleteSort, t: RosterDict): string {
  if (sort === 'compliance') return t.sort_compliance;
  if (sort === 'name') return t.sort_name;
  if (sort === 'next') return t.sort_next;
  return t.sort_load;
}

function reasonLabel(reason: AttentionReason, t: RosterDict): string {
  if (reason === 'overload') return t.reason_overload;
  if (reason === 'risk') return t.reason_risk;
  if (reason === 'low_compliance') return t.reason_low_compliance;
  if (reason === 'no_plan') return t.reason_no_plan;
  return t.reason_payment;
}

function StatusChip({ status }: { status: keyof typeof STATUS_PRESENTATION }) {
  const { label, level } = STATUS_PRESENTATION[status];
  return (
    <span className="flex w-fit items-center gap-1.5 rounded-full bg-[color:var(--color-surface-inset)] px-2.5 py-1 text-2xs font-bold text-[color:var(--color-text-strong)]">
      <span
        aria-hidden
        className="size-1.5 rounded-full"
        style={{ background: level === 'neutral' ? 'var(--color-label)' : HEALTH_COLOR[level] }}
      />
      {label}
    </span>
  );
}

/** Rótulo de columna / de sección. Mismo tratamiento en toda la pantalla. */
function ColLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function AthletesView({
  athletes,
  stats,
  sportFilters,
  activeSport,
  sort,
  expandedAthleteId,
  detail,
  weeks,
  weekCount,
  attention,
  pendingRequests,
  ownedGroups,
  isLoading,
  isError,
  isDetailLoading,
  isWeekLoading,
  isFiltered,
  now,
  requestsHref,
  groupsHref,
  billingHref,
  groupHref,
  sessionHref,
  onToggleAthlete,
  onChangeSport,
  onChangeSort,
  onChangeWeekCount,
  onRetry,
}: AthletesViewProps) {
  const dict = useDict(ATHLETES_DICTIONARIES);
  const t = dict.roster;

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" className="text-[color:var(--color-primary)]" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <Text className="text-sm text-[color:var(--color-danger)]">{t.error_body}</Text>
        <button
          type="button"
          data-event-id="athletes.list.retry"
          onClick={onRetry}
          className="rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5 text-sm font-semibold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]"
        >
          {t.retry}
        </button>
      </div>
    );
  }

  // Motivo de aviso por atleta: la fila lo usa para encender su carril de color. Se
  // deriva de la MISMA lista que pinta la barra lateral, así que la fila marcada en rojo
  // y el aviso de la derecha nunca pueden discrepar.
  const attentionByAthlete = new Map(attention.map((item) => [item.athleteId, item]));

  return (
    <div className="grid grid-cols-1 gap-6 px-6 py-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[color:var(--color-text-strong)]">
              {t.title}
            </h1>
            {stats && (
              <p className="mt-1 text-sm text-[color:var(--color-text-muted)]">
                {stats.active} {t.subtitle_active} {stats.total}
                {stats.newThisMonth > 0 && ` · ${stats.newThisMonth} ${t.subtitle_new}`}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <HeaderAction Icon={Upload} label={t.action_import} eventId="athletes.import.open" />
            <HeaderAction Icon={Filter} label={t.action_filter} eventId="athletes.filter.open" />
            <button
              type="button"
              data-event-id="athletes.create.open"
              className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
            >
              <Plus size={15} strokeWidth={2.2} />
              {t.action_add}
            </button>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SportFilters
            sportFilters={sportFilters}
            activeSport={activeSport}
            allLabel={t.filter_all}
            onChangeSport={onChangeSport}
          />
          <label className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
            {t.sort_label}
            <select
              value={sort}
              onChange={(e) => onChangeSort(e.target.value as AthleteSort)}
              data-event-id="athletes.list.sort"
              className="rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-xs font-bold text-[color:var(--color-text-strong)] outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {sortLabel(s, t)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {athletes.length === 0 ? (
          <EmptyState filtered={isFiltered} onClear={() => onChangeSport(null)} t={t} />
        ) : (
          <div className="flex flex-col gap-2">
            {/* Cabecera de columnas: los rótulos se dicen UNA vez. */}
            <div className={cn('hidden px-4', ROW_GRID)}>
              <ColLabel>{t.stat_total}</ColLabel>
              <ColLabel>{t.card_load}</ColLabel>
              <ColLabel>{t.card_compliance}</ColLabel>
              <ColLabel>{t.card_next}</ColLabel>
              <ColLabel>{t.stat_active}</ColLabel>
              <span />
            </div>

            <ul className="flex flex-col gap-2">
              {athletes.map((a) => (
                <AthleteRow
                  key={a.id}
                  athlete={a}
                  expanded={a.id === expandedAthleteId}
                  alert={attentionByAthlete.get(a.id) ?? null}
                  detail={a.id === expandedAthleteId ? detail : null}
                  weeks={a.id === expandedAthleteId ? weeks : []}
                  weekCount={weekCount}
                  isDetailLoading={isDetailLoading}
                  isWeekLoading={isWeekLoading}
                  now={now}
                  t={t}
                  td={dict.detail}
                  sessionHref={sessionHref}
                  onToggle={() => onToggleAthlete(a.id)}
                  onChangeWeekCount={onChangeWeekCount}
                />
              ))}
            </ul>
          </div>
        )}
      </div>

      <CoachSidebar
        attention={attention}
        pendingRequests={pendingRequests}
        ownedGroups={ownedGroups}
        stats={stats}
        expandedAthleteId={expandedAthleteId}
        requestsHref={requestsHref}
        groupsHref={groupsHref}
        billingHref={billingHref}
        groupHref={groupHref}
        onToggleAthlete={onToggleAthlete}
        t={t}
        requestsDict={dict.requests}
      />
    </div>
  );
}

function HeaderAction({
  Icon,
  label,
  eventId,
}: {
  Icon: typeof Upload;
  label: string;
  eventId: string;
}) {
  return (
    <button
      type="button"
      data-event-id={eventId}
      className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5 text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
    >
      <Icon size={14} strokeWidth={1.9} />
      {label}
    </button>
  );
}

/** Chips de deporte: salen del roster real, con su baldosa y su recuento. */
function SportFilters({
  sportFilters,
  activeSport,
  allLabel,
  onChangeSport,
}: {
  sportFilters: AthletesViewProps['sportFilters'];
  activeSport: string | null;
  allLabel: string;
  onChangeSport: (code: string | null) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {sportFilters.map((f) => {
        const active = f.code === activeSport;
        return (
          <button
            key={f.code ?? 'all'}
            type="button"
            aria-pressed={active}
            data-event-id="athletes.list.filter_sport"
            onClick={() => onChangeSport(f.code)}
            className={cn(
              'flex items-center gap-2 rounded-full py-1 pr-3 text-xs font-semibold transition-colors',
              f.code ? 'pl-1' : 'pl-3.5',
              active
                ? 'border border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)]'
                : 'border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
            )}
          >
            {f.code && <SportTile sport={f.code} size={22} className="rounded-full" />}
            {f.code === null ? allLabel : f.label}
            <span className="font-mono text-3xs tabular-nums opacity-60">{f.count}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Una fila del roster y, desplegada bajo ella, su ficha completa.
 *
 * El carril de color de la izquierda se enciende SOLO cuando esa persona tiene un aviso.
 * Pintarlo siempre —verde para quien va bien— convierte la columna en una guirnalda y
 * deja de señalar nada: lo que se ve es lo que se sale de lo normal.
 */
function AthleteRow({
  athlete,
  expanded,
  alert,
  detail,
  weeks,
  weekCount,
  isDetailLoading,
  isWeekLoading,
  now,
  t,
  td,
  sessionHref,
  onToggle,
  onChangeWeekCount,
}: {
  athlete: AthletesViewProps['athletes'][number];
  expanded: boolean;
  alert: AttentionItem | null;
  detail: AthletesViewProps['detail'];
  weeks: AthleteWeek[];
  weekCount: WeekRange;
  isDetailLoading: boolean;
  isWeekLoading: boolean;
  now: Date;
  t: RosterDict;
  td: DetailDict;
  sessionHref: (sessionId: string) => string;
  onToggle: () => void;
  onChangeWeekCount: (count: WeekRange) => void;
}) {
  const pct = compliancePct(athlete.completedSessions, athlete.plannedSessions);
  const deviation = formatLoadDeviation(athlete.weeklyLoad, athlete.plannedLoad);
  const devLevel = loadDeviationLevel(athlete.weeklyLoad, athlete.plannedLoad);
  const next = formatNextSession(athlete.nextSessionAtUtc, now);

  return (
    <li
      className={cn(
        'relative overflow-hidden rounded-[14px] border bg-[color:var(--color-surface)] transition-colors',
        expanded
          ? 'border-[color:var(--color-text-strong)]'
          : 'border-[color:var(--color-border)] hover:border-[color:var(--color-label)]',
      )}
    >
      {alert && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-[3px]"
          style={{ background: HEALTH_COLOR[alert.level] }}
        />
      )}

      <button
        type="button"
        aria-expanded={expanded}
        data-event-id="athletes.list.select"
        onClick={onToggle}
        className={cn(
          'w-full px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--color-primary)]',
          'flex flex-col gap-3 md:items-center md:gap-3',
          ROW_GRID,
        )}
      >
        {/* Identidad */}
        <span className="flex min-w-0 items-center gap-3">
          <AthleteAvatar name={athlete.name} sport={athlete.sport} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[15px] font-extrabold leading-tight text-[color:var(--color-text-strong)]">
              {athlete.name}
            </span>
            <span className="flex items-center gap-1.5 truncate text-2xs text-[color:var(--color-text-muted)]">
              {athlete.planName} · {formatEur(athlete.planPriceCents)}
              {t.card_per_month}
              {athlete.paymentOverdue && (
                <CreditCard
                  size={12}
                  strokeWidth={2.2}
                  aria-label={t.card_overdue}
                  style={{ color: 'var(--color-warn)' }}
                />
              )}
              {athlete.sikuGrade && (
                <span className="rounded bg-[color:var(--color-surface-inset)] px-1.5 font-bold text-[color:var(--color-text-strong)]">
                  {athlete.sikuGrade}
                </span>
              )}
            </span>
          </span>
        </span>

        {/* Carga: la cifra grande, el plan pequeño debajo y la desviación en color. */}
        <span className="flex items-baseline gap-1.5 md:flex-col md:items-start md:gap-0">
          <span className="flex items-baseline gap-1">
            <span className="font-[family-name:var(--font-display)] text-[21px] font-extrabold leading-none tabular-nums text-[color:var(--color-text-strong)]">
              {athlete.weeklyLoad}
            </span>
            {deviation && (
              <span
                className="text-2xs font-extrabold leading-none"
                style={{ color: HEALTH_COLOR[devLevel] }}
              >
                {deviation}
              </span>
            )}
          </span>
          <span className="text-2xs text-[color:var(--color-label)] md:mt-1">
            {athlete.plannedLoad} {t.card_load_plan}
          </span>
        </span>

        {/* Cumplimiento */}
        <span className="flex items-baseline gap-1.5 md:flex-col md:items-start md:gap-0">
          <span
            className="font-[family-name:var(--font-display)] text-[21px] font-extrabold leading-none tabular-nums"
            style={{ color: HEALTH_COLOR[complianceLevel(pct)] }}
          >
            {pct} %
          </span>
          <span className="text-2xs text-[color:var(--color-label)] md:mt-1">
            {athlete.completedSessions}/{athlete.plannedSessions}
          </span>
        </span>

        {/* Próxima sesión */}
        <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
          {next ?? (
            <span className="font-semibold text-[color:var(--color-label)]">
              {t.card_no_next_short}
            </span>
          )}
        </span>

        <StatusChip status={athlete.status} />

        <ChevronDown
          size={16}
          strokeWidth={2.2}
          aria-hidden
          className={cn(
            'hidden shrink-0 text-[color:var(--color-label)] transition-transform md:block',
            expanded && 'rotate-180',
          )}
        />
      </button>

      {expanded && (
        <div className="border-t border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] px-4 py-4">
          {isDetailLoading || !detail ? (
            <div className="flex min-h-[160px] items-center justify-center">
              <Spinner size="md" className="text-[color:var(--color-primary)]" />
            </div>
          ) : (
            <AthleteRecord
              detail={detail}
              weeks={weeks}
              weekCount={weekCount}
              isWeekLoading={isWeekLoading}
              now={now}
              t={td}
              sessionHref={sessionHref}
              onClose={onToggle}
              onChangeWeekCount={onChangeWeekCount}
            />
          )}
        </div>
      )}
    </li>
  );
}

/**
 * La ficha desplegada. Dos columnas en pantalla ancha: a la izquierda LO QUE VA A PASAR
 * (la semana en curso, que es sobre lo que se actúa) y a la derecha LO QUE HAY FIRMADO
 * (temporada, plan y pagos). Las acciones cierran abajo, a lo ancho.
 */
function AthleteRecord({
  detail,
  weeks,
  weekCount,
  isWeekLoading,
  now,
  t,
  sessionHref,
  onClose,
  onChangeWeekCount,
}: {
  detail: NonNullable<AthletesViewProps['detail']>;
  weeks: AthleteWeek[];
  weekCount: WeekRange;
  isWeekLoading: boolean;
  now: Date;
  t: DetailDict;
  sessionHref: (sessionId: string) => string;
  onClose: () => void;
  onChangeWeekCount: (count: WeekRange) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ColLabel>{t.section_week}</ColLabel>
            <WeekRangeToggle count={weekCount} t={t} onChange={onChangeWeekCount} />
          </div>
          <WeekStrip
            weeks={weeks}
            isLoading={isWeekLoading}
            now={now}
            t={t}
            sessionHref={sessionHref}
          />
        </section>

        <div className="flex min-w-0 flex-col gap-4">
          <SeasonBlock detail={detail} t={t} />
          <PlanBlock detail={detail} t={t} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-[color:var(--color-border)] pt-3">
        <RecordAction
          Icon={ClipboardList}
          label={t.action_assign_plan}
          eventId="athletes.detail.assign_plan"
        />
        <RecordAction
          Icon={CalendarPlus}
          label={t.action_schedule}
          eventId="athletes.detail.schedule"
        />
        <RecordAction Icon={LineChart} label={t.action_report} eventId="athletes.detail.report" />
        <RecordAction
          Icon={MessageCircle}
          label={t.message}
          eventId="athletes.detail.message"
          primary
        />
        <button
          type="button"
          onClick={onClose}
          className="ml-auto text-2xs font-bold text-[color:var(--color-text-muted)] underline hover:text-[color:var(--color-text-strong)]"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}

/**
 * Control de horizonte: una semana o dos. Dos botones y no un `select` porque son dos
 * opciones y el gesto tiene que costar un clic, no tres.
 */
function WeekRangeToggle({
  count,
  t,
  onChange,
}: {
  count: WeekRange;
  t: DetailDict;
  onChange: (count: WeekRange) => void;
}) {
  return (
    <span
      className="flex items-center gap-0.5 rounded-full bg-[color:var(--color-surface-inset)] p-0.5"
      aria-label={t.week_range}
    >
      {([1, 2] as const).map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={count === value}
          data-event-id="athletes.detail.week_range"
          onClick={() => onChange(value)}
          className={cn(
            'rounded-full px-2.5 py-1 text-3xs font-bold transition-colors',
            count === value
              ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs'
              : 'text-[color:var(--color-label)] hover:text-[color:var(--color-text-strong)]',
          )}
        >
          {value === 1 ? t.week_range_one : t.week_range_two}
        </button>
      ))}
    </span>
  );
}

/**
 * La semana del atleta: LA MISMA rejilla que el calendario de programación.
 *
 * Antes esto eran cajitas propias —grises, con un filete negro a la izquierda y el deporte
 * reducido a una baldosa de 15 px—, y no se parecían en nada a lo que el mismo entrenador
 * acababa de programar dos pantallas más allá. Ahora la columna de día es
 * `SessionDayColumn` y cada sesión una `SessionCard` (`shared/ui`), las mismas primitivas
 * que pinta el calendario: color del deporte, pictograma, título y duración, y el
 * tratamiento «realizada» (tarjeta blanca con borde del deporte) para lo que ya está hecho.
 *
 * Pulsar una sesión no abre nada aquí: lleva al EDITOR de esa sesión, que es donde se
 * modifica de verdad. Duplicar la edición en la ficha sería un segundo sitio donde tocar lo
 * mismo, y acabarían discrepando.
 *
 * Descanso PLANIFICADO y día vacío se siguen pintando distinto: uno es una decisión del
 * entrenador y el otro un hueco por llenar.
 */
function WeekStrip({
  weeks,
  isLoading,
  now,
  t,
  sessionHref,
}: {
  weeks: AthleteWeek[];
  isLoading: boolean;
  now: Date;
  t: DetailDict;
  sessionHref: (sessionId: string) => string;
}) {
  if (isLoading || weeks.length === 0) {
    return (
      <div className="flex h-[132px] items-center justify-center rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
        <Spinner size="sm" className="text-[color:var(--color-primary)]" />
      </div>
    );
  }

  const hoy = now.toISOString().slice(0, 10);

  // Los totales se suman sobre lo que se está VIENDO. Enseñar dos semanas y un pie que solo
  // cuenta la primera es una cifra que no cuadra con lo que hay encima.
  const totals = weeks.reduce(
    (acc, w) => ({
      sessions: acc.sessions + w.totals.sessions,
      minutes: acc.minutes + w.totals.minutes,
      loadTss: acc.loadTss + w.totals.loadTss,
      plannedTss: acc.plannedTss + w.totals.plannedTss,
    }),
    { sessions: 0, minutes: 0, loadTss: 0, plannedTss: 0 },
  );
  const cumplido = totals.plannedTss
    ? Math.round((totals.loadTss / totals.plannedTss) * 100)
    : null;

  return (
    <div className="flex flex-col gap-2">
      {weeks.map((week, weekIndex) => (
        <div key={week.weekStartUtc} className="flex flex-col gap-1">
          {/* El rótulo de la semana solo aparece cuando hay más de una: con una sola sobra,
              porque la sección ya se llama "Semana en curso". */}
          {weeks.length > 1 && <ColLabel>{weekIndex === 0 ? t.week_this : t.week_next}</ColLabel>}
          <div className="grid grid-cols-7 gap-1.5">
            {week.days.map((day, i) => {
              const esHoy = day.dateUtc.slice(0, 10) === hoy;
              return (
                <SessionDayColumn
                  key={day.dateUtc}
                  density="compact"
                  selected={esHoy}
                  header={
                    <ColLabel
                      className={esHoy ? 'text-[color:var(--color-text-strong)]' : undefined}
                    >
                      {DIAS[i]}
                    </ColLabel>
                  }
                  meta={
                    day.loadTss > 0 ? (
                      <span className="font-mono text-3xs tabular-nums text-[color:var(--color-label)]">
                        {day.loadTss}
                      </span>
                    ) : undefined
                  }
                >
                  {day.rest && (
                    <span className="rounded-[6px] bg-[color:var(--color-surface-inset)] px-1.5 py-1 text-3xs font-bold text-[color:var(--color-label)]">
                      {t.week_rest}
                    </span>
                  )}

                  {day.sessions.map((s) => (
                    <SessionCard
                      key={s.id}
                      density="compact"
                      href={sessionHref(s.id)}
                      data-event-id="athletes.detail.open_session"
                      // El tooltip lleva el detalle que no cabe en una columna de un séptimo
                      // de la tira ("2000 m · Z1-Z2"): en la cajita solo entra la duración.
                      title={s.summary ? `${s.title} · ${s.summary}` : s.title}
                      session={{
                        id: s.id,
                        title: s.title,
                        subtitle: `${s.durationMin} ${t.minutes}`,
                        sport: s.sport,
                        // `done` es el mismo concepto que el `completed` del calendario, y
                        // por tanto tiene que verse igual: tarjeta blanca con borde del
                        // deporte, no un gris atenuado que parece deshabilitado.
                        status: s.done ? 'completed' : 'planned',
                      }}
                    />
                  ))}
                </SessionDayColumn>
              );
            })}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-2xs text-[color:var(--color-text-muted)]">
        <span>
          <strong className="text-[color:var(--color-text-strong)]">{totals.sessions}</strong>{' '}
          {t.week_sessions}
        </span>
        <span>
          <strong className="text-[color:var(--color-text-strong)]">{totals.minutes}</strong>{' '}
          {t.week_minutes}
        </span>
        <span>
          <strong className="text-[color:var(--color-text-strong)]">{totals.loadTss}</strong>{' '}
          {t.week_load}
          {cumplido !== null && ` · ${cumplido} % ${t.week_of_plan}`}
        </span>
      </div>
    </div>
  );
}

function SeasonBlock({
  detail,
  t,
}: {
  detail: NonNullable<AthletesViewProps['detail']>;
  t: DetailDict;
}) {
  if (!detail.season) {
    // Sin temporada la acción que toca es crearla, no esconder el bloque.
    return (
      <section className="flex flex-col gap-2">
        <ColLabel>{t.section_season}</ColLabel>
        <div className="flex flex-col items-start gap-2 rounded-[12px] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3">
          <span className="text-xs text-[color:var(--color-text-muted)]">{t.season_none}</span>
          <button
            type="button"
            data-event-id="athletes.detail.create_season"
            className="rounded-full bg-[color:var(--color-primary)] px-3.5 py-2 text-2xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
          >
            {t.season_create}
          </button>
        </div>
      </section>
    );
  }

  const season = detail.season;
  const avance = Math.min(100, Math.round((season.weekIndex / season.weekCount) * 100));

  return (
    <section className="flex flex-col gap-2">
      <ColLabel>{t.section_season}</ColLabel>
      <div className="flex flex-col gap-2.5 rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
            {season.name}
          </span>
          <span className="shrink-0 rounded-full bg-[color:var(--color-primary-soft)] px-2.5 py-0.5 text-2xs font-bold text-[color:var(--color-text-strong)]">
            {season.phase}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-2xs text-[color:var(--color-text-muted)]">
          <span>
            {t.season_week} {season.weekIndex} {t.season_of} {season.weekCount}
          </span>
          <span className="font-bold text-[color:var(--color-text-strong)]">{avance} %</span>
        </div>
        <span className="relative block h-1.5 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
          <span
            className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--color-primary)]"
            style={{ width: `${avance}%` }}
          />
        </span>

        {/* El objetivo solo se pinta si está declarado: nada de "—". */}
        {season.targetEventName && (
          <span className="flex items-center gap-2 text-2xs text-[color:var(--color-text-muted)]">
            <Flag size={12} strokeWidth={2} className="shrink-0" />
            {season.targetEventName}
            {season.targetEventDateUtc &&
              ` · ${new Date(season.targetEventDateUtc).toLocaleDateString('es-ES', {
                day: 'numeric',
                month: 'short',
              })}`}
          </span>
        )}

        <button
          type="button"
          data-event-id="athletes.detail.open_season"
          className="flex items-center gap-1.5 pt-0.5 text-2xs font-bold text-[color:var(--color-text-strong)] hover:opacity-80"
        >
          {t.view_plan}
          <ChevronRight size={13} strokeWidth={2.4} />
        </button>
      </div>
    </section>
  );
}

function PlanBlock({
  detail,
  t,
}: {
  detail: NonNullable<AthletesViewProps['detail']>;
  t: DetailDict;
}) {
  return (
    <section className="flex flex-col gap-2">
      <ColLabel>{t.section_plan}</ColLabel>
      <div className="flex flex-col gap-2 rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
              {detail.planName}
            </div>
            <div className="truncate text-2xs text-[color:var(--color-text-muted)]">
              {detail.planFocus}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="font-[family-name:var(--font-display)] text-base font-extrabold text-[color:var(--color-text-strong)]">
              {formatEur(detail.revenueTotalCents)}
            </div>
            <div className="text-3xs text-[color:var(--color-label)]">{t.billed}</div>
          </div>
        </div>

        <ul className="flex flex-col gap-1 border-t border-[color:var(--color-border)] pt-2">
          {detail.payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 text-2xs">
              <span className="text-[color:var(--color-text-muted)]">
                {new Date(p.dateUtc).toLocaleDateString('es-ES', {
                  day: 'numeric',
                  month: 'short',
                })}
              </span>
              <span className="ml-auto font-bold text-[color:var(--color-text-strong)]">
                {formatEur(p.amountCents)}
              </span>
              <span
                className="rounded-md bg-[color:var(--color-surface-inset)] px-1.5 py-0.5 text-3xs font-bold"
                style={{
                  color: p.status === 'paid' ? 'var(--color-success)' : 'var(--color-warn)',
                }}
              >
                {p.status === 'paid' ? t.paid : t.payment_pending}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function RecordAction({
  Icon,
  label,
  eventId,
  primary,
}: {
  Icon: typeof ClipboardList;
  label: string;
  eventId: string;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      data-event-id={eventId}
      className={cn(
        'flex items-center gap-1.5 rounded-full px-3.5 py-2 text-2xs font-bold transition-colors',
        primary
          ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] hover:opacity-90'
          : 'border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]',
      )}
    >
      <Icon size={13} strokeWidth={2} />
      {label}
    </button>
  );
}

function EmptyState({
  filtered,
  onClear,
  t,
}: {
  filtered: boolean;
  onClear: () => void;
  t: RosterDict;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-14 text-center">
      <UserPlus size={26} strokeWidth={1.6} className="text-[color:var(--color-label)]" />
      <Text className="text-sm font-semibold text-[color:var(--color-text-strong)]">
        {filtered ? t.empty_filtered_title : t.empty_title}
      </Text>
      {filtered ? (
        <button
          type="button"
          onClick={onClear}
          data-event-id="athletes.list.filter_sport"
          className="text-xs font-bold text-[color:var(--color-text-strong)] underline"
        >
          {t.empty_filtered_action}
        </button>
      ) : (
        <Text tone="muted" className="max-w-sm text-xs">
          {t.empty_body}
        </Text>
      )}
    </div>
  );
}

// ─── Barra lateral: la lista de trabajo ─────────────────────────────

/**
 * Lo que la lista no puede contestar de un vistazo. Cuatro bloques en el orden en que un
 * entrenador los atiende: quién tiene un problema, quién quiere entrar, qué falta por
 * cobrar y qué grupos llevas.
 */
function CoachSidebar({
  attention,
  pendingRequests,
  ownedGroups,
  stats,
  expandedAthleteId,
  requestsHref,
  groupsHref,
  billingHref,
  groupHref,
  onToggleAthlete,
  t,
  requestsDict,
}: {
  attention: AttentionItem[];
  pendingRequests: AthletesViewProps['pendingRequests'];
  ownedGroups: AthletesViewProps['ownedGroups'];
  stats: AthletesViewProps['stats'];
  expandedAthleteId: string | null;
  requestsHref: string;
  groupsHref: string;
  billingHref: string;
  groupHref: (groupId: string) => string;
  onToggleAthlete: (athleteId: string) => void;
  t: RosterDict;
  requestsDict: AthletesDict['requests'];
}) {
  return (
    <aside className="flex h-fit flex-col gap-4 xl:sticky xl:top-6">
      <SideCard
        title={t.side_attention}
        hint={attention.length > 0 ? t.side_attention_hint : undefined}
        count={attention.length || undefined}
      >
        {attention.length === 0 ? (
          <p className="text-2xs text-[color:var(--color-text-muted)]">{t.side_attention_empty}</p>
        ) : (
          <ul className="-mx-1 flex flex-col">
            {attention.map((item) => (
              <li key={item.athleteId}>
                <button
                  type="button"
                  data-event-id="athletes.attention.open"
                  onClick={() => onToggleAthlete(item.athleteId)}
                  aria-pressed={item.athleteId === expandedAthleteId}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-[10px] px-1 py-2 text-left transition-colors',
                    item.athleteId === expandedAthleteId
                      ? 'bg-[color:var(--color-surface-inset)]'
                      : 'hover:bg-[color:var(--color-surface-muted)]',
                  )}
                >
                  <SportTile sport={item.sport} size={26} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)]">
                      {item.name}
                    </span>
                    <span className="truncate text-3xs text-[color:var(--color-text-muted)]">
                      {reasonLabel(item.reason, t)}
                      {item.alsoCount > 0 &&
                        ` · +${item.alsoCount} ${
                          item.alsoCount === 1 ? t.reason_also_one : t.reason_also_many
                        }`}
                    </span>
                  </span>
                  {item.value && (
                    <span
                      className="ml-auto shrink-0 text-xs font-extrabold tabular-nums"
                      style={{ color: HEALTH_COLOR[item.level] }}
                    >
                      {item.value}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </SideCard>

      <SideCard
        title={t.side_requests}
        count={pendingRequests.length || undefined}
        href={pendingRequests.length > 0 ? requestsHref : undefined}
        action={t.side_requests_action}
        eventId="athletes.requests.open"
      >
        {pendingRequests.length === 0 ? (
          <p className="text-2xs text-[color:var(--color-text-muted)]">{t.side_requests_empty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {pendingRequests.map((r) => (
              <li key={r.id} className="flex items-center gap-2.5">
                <SportTile sport={r.sport} size={26} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)]">
                    {r.name}
                  </span>
                  <span className="truncate text-3xs text-[color:var(--color-text-muted)]">
                    {r.target.kind === 'group' && r.target.groupName
                      ? `${requestsDict.target_group} ${r.target.groupName}`
                      : requestsDict.target_coaching}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </SideCard>

      <SideCard
        title={t.side_billing}
        href={stats && stats.pendingPayment > 0 ? billingHref : undefined}
        action={t.side_billing_action}
        eventId="athletes.billing.open"
      >
        {stats && stats.pendingPayment > 0 ? (
          <div className="flex items-baseline gap-2">
            <span
              className="font-[family-name:var(--font-display)] text-2xl font-extrabold leading-none"
              style={{ color: 'var(--color-warn)' }}
            >
              {formatEur(stats.pendingPaymentCents)}
            </span>
            <span className="text-2xs text-[color:var(--color-text-muted)]">
              {stats.pendingPayment} {t.side_billing_athletes}
            </span>
          </div>
        ) : (
          <p className="text-2xs text-[color:var(--color-text-muted)]">{t.side_billing_empty}</p>
        )}
      </SideCard>

      <SideCard
        title={t.side_groups}
        href={groupsHref}
        action={t.side_groups_action}
        eventId="athletes.groups.open"
      >
        {ownedGroups.length === 0 ? (
          <p className="text-2xs text-[color:var(--color-text-muted)]">{t.side_groups_empty}</p>
        ) : (
          <ul className="-mx-1 flex flex-col">
            {ownedGroups.map((g) => (
              <li key={g.id}>
                <Link
                  href={groupHref(g.id)}
                  data-event-id="athletes.groups.manage"
                  className="flex items-center gap-2.5 rounded-[10px] px-1 py-2 transition-colors hover:bg-[color:var(--color-surface-muted)]"
                >
                  <SportTile sport={g.sport} size={26} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)]">
                      {g.name}
                    </span>
                    <span className="text-3xs text-[color:var(--color-text-muted)]">
                      {g.memberCount} {t.side_members}
                    </span>
                  </span>
                  <ChevronRight
                    size={14}
                    strokeWidth={2.2}
                    className="ml-auto shrink-0 text-[color:var(--color-label)]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SideCard>
    </aside>
  );
}

/** Tarjeta de la barra lateral: título, recuento opcional y un enlace de cierre. */
function SideCard({
  title,
  hint,
  count,
  href,
  action,
  eventId,
  children,
}: {
  title: string;
  hint?: string;
  count?: number;
  href?: string;
  action?: string;
  eventId?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4">
      <div className="mb-2.5 flex items-baseline gap-2">
        <ColLabel>{title}</ColLabel>
        {count !== undefined && (
          <span className="rounded-full bg-[color:var(--color-text-strong)] px-1.5 text-3xs font-bold leading-[15px] text-[color:var(--color-surface)]">
            {count}
          </span>
        )}
        {hint && <span className="ml-auto text-3xs text-[color:var(--color-label)]">{hint}</span>}
      </div>

      {children}

      {href && action && (
        <Link
          href={href}
          data-event-id={eventId}
          className="mt-3 flex items-center gap-1 text-2xs font-bold text-[color:var(--color-text-strong)] hover:opacity-80"
        >
          {action}
          <ChevronRight size={13} strokeWidth={2.4} />
        </Link>
      )}
    </section>
  );
}
