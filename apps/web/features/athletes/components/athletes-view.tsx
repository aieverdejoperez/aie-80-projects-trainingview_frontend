// figma-frame: /athletes
//
// Atletas · Todos — maestro-detalle: rejilla de tarjetas + panel del atleta elegido.
// Diseño de referencia: Figma 11562-1904.
//
// Qué cambia respecto al diseño, y por qué:
//
// · La barra de carga ahora SIGNIFICA algo. En el Figma cada tarjeta enseñaba un número
//   suelto ("420") sobre una barra de color sin escala: no se podía saber si 420 era
//   mucho o poco, ni por qué una barra salía verde y otra roja. Aquí la barra es la
//   carga REAL sobre la PLANIFICADA, con la desviación escrita al lado ("−7 %"), y el
//   color sale de umbrales declarados una sola vez en `lib/athlete-health.ts`.
//
// · "Descanso" y "En pausa" dejan de parecer problemas. En el diseño llevaban el mismo
//   tratamiento que "En riesgo", que hace perseguir a gente que está donde debe.
//
// · La rejilla se ordena y se filtra por deporte con datos reales, no con una lista de
//   deportes escrita a mano; y el panel de detalle es una región con foco propio.

'use client';

import { ATHLETES_DICTIONARIES, type AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { sportGlyphForCode } from '@/shared/sports-catalog';
import { Spinner, SportGlyph, Text } from '@/shared/ui';
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Filter,
  Flag,
  LineChart,
  MessageCircle,
  Plus,
  Upload,
  Users,
} from 'lucide-react';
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
import type { AthleteSort, AthletesViewProps } from './athletes-view-props';

type RosterDict = AthletesDict['roster'];
type DetailDict = AthletesDict['detail'];

const SORTS: AthleteSort[] = ['load', 'compliance', 'name', 'next'];

function sortLabel(sort: AthleteSort, t: RosterDict): string {
  if (sort === 'compliance') return t.sort_compliance;
  if (sort === 'name') return t.sort_name;
  if (sort === 'next') return t.sort_next;
  return t.sort_load;
}

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.34 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] font-bold text-[color:var(--color-surface)]"
    >
      {initials(name)}
    </span>
  );
}

function StatusDot({ status }: { status: keyof typeof STATUS_PRESENTATION }) {
  const { label, level } = STATUS_PRESENTATION[status];
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-surface-inset)] px-2.5 py-1 text-2xs font-bold text-[color:var(--color-text-strong)]">
      <span
        aria-hidden
        className="size-1.5 rounded-full"
        style={{ background: level === 'neutral' ? 'var(--color-label)' : HEALTH_COLOR[level] }}
      />
      {label}
    </span>
  );
}

/** Barra CON escala: el relleno es carga/plan y la muesca marca el 100 % del plan. */
function LoadBar({ actual, planned }: { actual: number; planned: number }) {
  const level = loadDeviationLevel(actual, planned);
  const pct = Math.min(100, Math.round((actual / Math.max(planned, 1)) * 77));
  return (
    <span className="relative block h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
      <span
        className="absolute inset-y-0 left-0 rounded-full"
        style={{ width: `${pct}%`, background: HEALTH_COLOR[level] }}
      />
      <span
        aria-hidden
        className="absolute inset-y-0 w-px bg-[color:var(--color-text-strong)] opacity-40"
        style={{ left: '77%' }}
      />
    </span>
  );
}

export function AthletesView({
  athletes,
  stats,
  sportFilters,
  activeSport,
  sort,
  selectedAthleteId,
  detail,
  isLoading,
  isError,
  isDetailLoading,
  isFiltered,
  now,
  onSelectAthlete,
  onChangeSport,
  onChangeSort,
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

  return (
    // Maestro-detalle solo a partir de xl. Por debajo el panel baja a una sección propia:
    // una columna de 380 px al lado de tarjetas de 300 no cabe en un portátil pequeño.
    <div className="grid grid-cols-1 gap-6 px-6 py-6 xl:grid-cols-[minmax(0,1fr)_380px]">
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
          {/* Importar · Filtrar · Añadir viven en la cabecera de SU pantalla. Estaban en
              una barra propia que repetía las cuatro pestañas que ya trae el top-nav. */}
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

        {stats && <RosterStatsStrip stats={stats} t={t} />}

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
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {athletes.map((a) => (
              <li key={a.id}>
                <AthleteCard
                  athlete={a}
                  selected={a.id === selectedAthleteId}
                  now={now}
                  t={t}
                  onSelect={() => onSelectAthlete(a.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <AthleteDetailPanel detail={detail} isLoading={isDetailLoading} now={now} t={dict.detail} />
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

/** Chips de deporte: salen del roster real, con su recuento. */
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
              'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
              active
                ? 'border border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                : 'border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
            )}
          >
            {f.code && (
              <SportGlyph name={sportGlyphForCode(f.code)} size={14} className="shrink-0" />
            )}
            {f.code === null ? allLabel : f.label}
            <span className="font-mono text-3xs tabular-nums opacity-70">{f.count}</span>
          </button>
        );
      })}
    </div>
  );
}

function RosterStatsStrip({
  stats,
  t,
}: {
  stats: NonNullable<AthletesViewProps['stats']>;
  t: RosterDict;
}) {
  const items = [
    {
      label: t.stat_total,
      value: String(stats.total),
      hint: `${stats.newThisMonth} ${t.stat_total_hint}`,
    },
    {
      label: t.stat_active,
      value: String(stats.active),
      hint: `${Math.round((stats.active / Math.max(stats.total, 1)) * 100)} % ${t.stat_active_hint}`,
    },
    {
      label: t.stat_risk,
      value: String(stats.atRisk),
      hint: t.stat_risk_hint,
      tone: stats.atRisk > 0 ? 'var(--color-danger)' : undefined,
      Icon: AlertTriangle,
    },
    {
      label: t.stat_payment,
      value: String(stats.pendingPayment),
      hint: formatEur(stats.pendingPaymentCents),
      tone: stats.pendingPayment > 0 ? 'var(--color-warn)' : undefined,
      Icon: CreditCard,
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-border)] lg:grid-cols-4">
      {items.map(({ label, value, hint, tone, Icon }) => (
        <div key={label} className="flex flex-col gap-1 bg-[color:var(--color-surface)] px-4 py-3">
          <span className="flex items-center gap-1.5 font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
            {Icon && <Icon size={12} strokeWidth={2} style={tone ? { color: tone } : undefined} />}
            {label}
          </span>
          <span
            className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[color:var(--color-text-strong)]"
            style={tone ? { color: tone } : undefined}
          >
            {value}
          </span>
          <span className="text-2xs text-[color:var(--color-text-muted)]">{hint}</span>
        </div>
      ))}
    </div>
  );
}

function AthleteCard({
  athlete,
  selected,
  now,
  t,
  onSelect,
}: {
  athlete: AthletesViewProps['athletes'][number];
  selected: boolean;
  now: Date;
  t: RosterDict;
  onSelect: () => void;
}) {
  const pct = compliancePct(athlete.completedSessions, athlete.plannedSessions);
  const deviation = formatLoadDeviation(athlete.weeklyLoad, athlete.plannedLoad);
  const devLevel = loadDeviationLevel(athlete.weeklyLoad, athlete.plannedLoad);
  const next = formatNextSession(athlete.nextSessionAtUtc, now);

  return (
    // Tarjeta COMPACTA. La anterior gastaba cinco filas y ~185 px para decir muy poco:
    // todo a 10-12 px, así que con 24 atletas no se leía nada de un vistazo. Ahora son
    // tres zonas y ~125 px, y lo que manda —las dos cifras y el aviso— va grande.
    <button
      type="button"
      aria-pressed={selected}
      data-event-id="athletes.list.select"
      onClick={onSelect}
      className={cn(
        'flex w-full flex-col gap-2.5 rounded-[14px] border px-4 py-3 text-left transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
        selected
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]'
          : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] hover:border-[color:var(--color-label)]',
      )}
    >
      {/* Identidad. El deporte va como distintivo SOBRE el avatar en vez de como icono
          suelto de 13 px en una línea de texto: se ve, y libera la segunda línea. */}
      <div className="flex items-center gap-2.5">
        <span className="relative shrink-0">
          <Avatar name={athlete.name} size={42} />
          <span className="absolute -bottom-0.5 -right-0.5 flex size-[19px] items-center justify-center rounded-full border-2 border-[color:var(--color-surface)] bg-[color:var(--color-surface-inset)]">
            <SportGlyph
              name={sportGlyphForCode(athlete.sport)}
              size={12}
              className="text-[color:var(--color-text-strong)]"
            />
          </span>
        </span>

        <span className="flex min-w-0 flex-col">
          <span className="truncate text-[15px] font-extrabold leading-tight text-[color:var(--color-text-strong)]">
            {athlete.name}
          </span>
          <span className="flex items-center gap-1.5 text-2xs text-[color:var(--color-text-muted)]">
            {athlete.planName} · {formatEur(athlete.planPriceCents)}
            {t.card_per_month}
            {athlete.sikuGrade && (
              <span className="rounded bg-[color:var(--color-surface-inset)] px-1.5 font-bold text-[color:var(--color-text-strong)]">
                {athlete.sikuGrade}
              </span>
            )}
          </span>
        </span>

        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {athlete.paymentOverdue && (
            <span
              title={t.card_overdue}
              className="flex size-[26px] items-center justify-center rounded-full bg-[color:var(--color-surface-inset)]"
            >
              <CreditCard size={15} strokeWidth={2} style={{ color: 'var(--color-warn)' }} />
            </span>
          )}
          <StatusDot status={athlete.status} />
        </span>
      </div>

      {/* Las tres cosas que se miran al escanear el roster, a tamaño de titular. */}
      <div className="flex items-end gap-3">
        <span className="flex flex-col">
          <span className="flex items-baseline gap-1">
            <span className="font-[family-name:var(--font-display)] text-[22px] font-extrabold leading-none text-[color:var(--color-text-strong)]">
              {athlete.weeklyLoad}
            </span>
            <span className="text-2xs text-[color:var(--color-text-muted)]">
              /{athlete.plannedLoad}
            </span>
            {deviation && (
              <span className="text-xs font-extrabold" style={{ color: HEALTH_COLOR[devLevel] }}>
                {deviation}
              </span>
            )}
          </span>
          <span className="mt-0.5 font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
            {t.card_load}
          </span>
        </span>

        <span className="flex flex-col">
          <span
            className="font-[family-name:var(--font-display)] text-[22px] font-extrabold leading-none"
            style={{ color: HEALTH_COLOR[complianceLevel(pct)] }}
          >
            {pct}%
          </span>
          <span className="mt-0.5 font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
            {t.card_compliance}
          </span>
        </span>

        <span className="ml-auto flex flex-col items-end">
          <span className="text-[15px] font-extrabold leading-none text-[color:var(--color-text-strong)]">
            {next ?? t.card_no_next_short}
          </span>
          <span className="mt-0.5 font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
            {t.card_next}
          </span>
        </span>
      </div>

      <LoadBar actual={athlete.weeklyLoad} planned={athlete.plannedLoad} />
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
      <Users size={26} strokeWidth={1.6} className="text-[color:var(--color-label)]" />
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

function AthleteDetailPanel({
  detail,
  isLoading,
  now,
  t,
}: {
  detail: AthletesViewProps['detail'];
  isLoading: boolean;
  now: Date;
  t: DetailDict;
}) {
  return (
    <aside
      aria-label={t.panel_label}
      className="h-fit rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 xl:sticky xl:top-6"
    >
      {isLoading && (
        <div className="flex min-h-[300px] items-center justify-center">
          <Spinner size="md" className="text-[color:var(--color-primary)]" />
        </div>
      )}

      {!isLoading && !detail && (
        <div className="flex min-h-[300px] flex-col items-center justify-center gap-2 text-center">
          <ArrowRight
            size={22}
            strokeWidth={1.8}
            className="rotate-180 text-[color:var(--color-label)] xl:rotate-0"
          />
          <Text tone="muted" className="text-xs">
            {t.placeholder}
          </Text>
        </div>
      )}

      {!isLoading && detail && <DetailBody detail={detail} now={now} t={t} />}
    </aside>
  );
}

function DetailBody({
  detail,
  now,
  t,
}: {
  detail: NonNullable<AthletesViewProps['detail']>;
  now: Date;
  t: DetailDict;
}) {
  const pct = compliancePct(detail.completedSessions, detail.plannedSessions);
  const max = Math.max(...detail.last7dLoad, 1);
  const dias = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <Avatar name={detail.name} size={56} />
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[color:var(--color-text-strong)]">
            {detail.name}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[color:var(--color-text-muted)]">
            <SportGlyph name={sportGlyphForCode(detail.sport)} size={13} />@{detail.handle}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[
          { v: String(detail.monthlySessions), l: t.stat_sessions },
          { v: String(detail.weeklyLoad), l: t.stat_load },
          { v: `${pct} %`, l: t.stat_compliance, c: HEALTH_COLOR[complianceLevel(pct)] },
          { v: `${detail.streakDays}`, l: t.stat_streak },
        ].map(({ v, l, c }) => (
          <div
            key={l}
            className="rounded-[12px] border border-[color:var(--color-border)] px-3 py-2.5"
          >
            <div
              className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]"
              style={c ? { color: c } : undefined}
            >
              {v}
            </div>
            <div className="text-2xs text-[color:var(--color-text-muted)]">{l}</div>
          </div>
        ))}
      </div>

      {/* TEMPORADA. Es lo que faltaba para poder entrenar a alguien desde aquí: sin
          fase, semana y objetivo, el panel solo decía cuánto paga y cuánto ha nadado. */}
      <section className="flex flex-col gap-2">
        <SectionLabel>{t.section_season}</SectionLabel>
        {detail.season ? (
          <div className="flex flex-col gap-2.5 rounded-[12px] border border-[color:var(--color-border)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
                {detail.season.name}
              </span>
              <span className="rounded-full bg-[color:var(--color-primary-soft)] px-2.5 py-0.5 text-2xs font-bold text-[color:var(--color-text-strong)]">
                {detail.season.phase}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-2xs text-[color:var(--color-text-muted)]">
              <span>
                {t.season_week} {detail.season.weekIndex} {t.season_of} {detail.season.weekCount}
              </span>
              <span className="font-bold text-[color:var(--color-text-strong)]">
                {Math.round((detail.season.weekIndex / detail.season.weekCount) * 100)} %
              </span>
            </div>
            <span className="relative block h-1.5 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--color-primary)]"
                style={{
                  width: `${Math.min(100, Math.round((detail.season.weekIndex / detail.season.weekCount) * 100))}%`,
                }}
              />
            </span>

            {/* El objetivo solo se pinta si está declarado: nada de "—". */}
            {detail.season.targetEventName && (
              <span className="flex items-center gap-2 text-2xs text-[color:var(--color-text-muted)]">
                <Flag size={12} strokeWidth={2} className="shrink-0" />
                {t.season_target}: {detail.season.targetEventName}
                {detail.season.targetEventDateUtc &&
                  ` · ${new Date(detail.season.targetEventDateUtc).toLocaleDateString('es-ES', {
                    day: 'numeric',
                    month: 'short',
                  })}`}
              </span>
            )}

            <ActionRow
              Icon={ChevronRight}
              label={t.view_plan}
              eventId="athletes.detail.open_season"
            />
          </div>
        ) : (
          // Sin temporada la acción que toca es crearla, no esconder el bloque.
          <div className="flex flex-col items-start gap-2 rounded-[12px] border border-dashed border-[color:var(--color-border)] p-3">
            <span className="text-xs text-[color:var(--color-text-muted)]">{t.season_none}</span>
            <button
              type="button"
              data-event-id="athletes.detail.create_season"
              className="rounded-full bg-[color:var(--color-primary)] px-3.5 py-2 text-2xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
            >
              {t.season_create}
            </button>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <SectionLabel>{t.section_plan}</SectionLabel>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-[color:var(--color-text-strong)]">
              {t.plan_prefix} {detail.planName}
            </div>
            <div className="text-2xs text-[color:var(--color-text-muted)]">{detail.planFocus}</div>
          </div>
          <div className="text-right">
            <div className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
              {formatEur(detail.revenueTotalCents)}
            </div>
            <div className="text-2xs text-[color:var(--color-text-muted)]">{t.billed}</div>
          </div>
        </div>
        <ul className="flex flex-col gap-1">
          {detail.payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[color:var(--color-text-muted)]">
                {new Date(p.dateUtc).toLocaleDateString('es-ES', {
                  day: 'numeric',
                  month: 'short',
                })}
              </span>
              <span className="ml-auto font-semibold text-[color:var(--color-text-strong)]">
                {formatEur(p.amountCents)}
              </span>
              <span
                className="rounded-md px-1.5 py-0.5 text-3xs font-bold"
                style={{
                  background: 'var(--color-surface-inset)',
                  color: p.status === 'paid' ? 'var(--color-success)' : 'var(--color-warn)',
                }}
              >
                {p.status === 'paid' ? t.paid : t.payment_pending}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <SectionLabel>{t.section_load}</SectionLabel>
        {/* Con etiqueta de día y con el máximo escrito: en el diseño era un gráfico sin
            eje ni escala, o sea una mancha. */}
        <div className="flex items-end gap-1.5" style={{ height: 72 }}>
          {detail.last7dLoad.map((v, i) => (
            <div key={dias[i]} className="flex flex-1 flex-col items-center gap-1">
              <div
                title={`${dias[i]}: ${v}`}
                className="w-full rounded-t-[3px]"
                style={{
                  height: Math.max(2, (v / max) * 52),
                  background: v === max ? 'var(--color-text-strong)' : 'var(--color-surface-inset)',
                }}
              />
              <span className="text-3xs text-[color:var(--color-label)]">{dias[i]}</span>
            </div>
          ))}
        </div>
        <div className="text-2xs text-[color:var(--color-text-muted)]">
          {t.load_max} {max} TSS
        </div>
      </section>

      {detail.upcomingSessions.length > 0 && (
        <section className="flex flex-col gap-2">
          <SectionLabel>{t.section_upcoming}</SectionLabel>
          {detail.upcomingSessions.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-3 rounded-[12px] border border-[color:var(--color-border)] px-3 py-2.5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[color:var(--color-surface-inset)] text-2xs font-bold uppercase text-[color:var(--color-text-strong)]">
                {new Date(s.startsAtUtc)
                  .toLocaleDateString('es-ES', { weekday: 'short' })
                  .slice(0, 3)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold text-[color:var(--color-text-strong)]">
                  {s.title}
                </span>
                <span className="block text-2xs text-[color:var(--color-text-muted)]">
                  {s.durationMin} {t.minutes}
                </span>
              </span>
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-2">
        <SectionLabel>{t.section_actions}</SectionLabel>
        <ActionRow
          Icon={ClipboardList}
          label={t.action_assign_plan}
          eventId="athletes.detail.assign_plan"
          boxed
        />
        <ActionRow
          Icon={CalendarPlus}
          label={t.action_schedule}
          eventId="athletes.detail.schedule"
          boxed
        />
        <ActionRow
          Icon={LineChart}
          label={t.action_report}
          eventId="athletes.detail.report"
          boxed
        />
      </section>

      <button
        type="button"
        data-event-id="athletes.detail.message"
        className="flex items-center justify-center gap-2 rounded-[10px] bg-[color:var(--color-primary)] px-4 py-3 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
      >
        <MessageCircle size={15} strokeWidth={2} />
        {t.message}
      </button>
    </div>
  );
}

/** Fila de acción del panel: icono, etiqueta y chevrón. `boxed` la enmarca. */
function ActionRow({
  Icon,
  label,
  eventId,
  boxed,
}: {
  Icon: typeof ClipboardList;
  label: string;
  eventId: string;
  boxed?: boolean;
}) {
  return (
    <button
      type="button"
      data-event-id={eventId}
      className={cn(
        'flex w-full items-center gap-2.5 text-xs font-bold text-[color:var(--color-text-strong)] transition-colors',
        boxed
          ? 'rounded-[10px] border border-[color:var(--color-border)] px-3 py-2.5 hover:bg-[color:var(--color-surface-muted)]'
          : 'pt-1 hover:opacity-80',
      )}
    >
      <Icon size={15} strokeWidth={1.9} className="shrink-0" />
      {label}
      <ChevronRight size={14} strokeWidth={2} className="ml-auto text-[color:var(--color-label)]" />
    </button>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
      {children}
    </span>
  );
}
