'use client';

// figma-frame: /business/dashboard
// dashboard-view.tsx — visual PURO del RESUMEN de negocio. Recibe DashboardViewProps;
// NO importa runtime de api/ (B8, sólo type-only del contrato).
//
// QUÉ PREGUNTA CONTESTA LA PANTALLA
//
// La versión anterior contestaba «¿cuánto llevo este mes?» y se quedaba ahí: cuatro
// números sueltos, un gráfico de losas grises y el 60 % inferior de la página EN BLANCO.
// Un entrenador no abre esto para mirar una cifra; lo abre para saber CÓMO VA y QUÉ TIENE
// QUE HACER HOY. De ahí la jerarquía nueva, de arriba abajo:
//
//   1. PULSO — el ingreso recurrente (lo que se repite cada mes) con su comparación contra
//      el mes anterior, y la serie de 12 meses debajo para que la cifra tenga historia.
//      Un número sin contexto no es información, es trivia.
//   2. CARTERA — altas y bajas del mes con su neto: es lo que EXPLICA el movimiento del
//      ingreso. Debajo, el resto de cifras del mes, que son consulta y no decisión.
//   3. TRABAJO PENDIENTE — cobros vencidos CON NOMBRE Y APELLIDOS y botón de reclamar,
//      renovaciones que vienen, y el registro de lo que ha pasado. Esta banda es la que
//      llenaba de blanco la pantalla anterior, y es justamente la parte accionable.
//
// EL GRÁFICO
//
// Antes eran seis losas de ~150 px sin eje ni escala, con las etiquetas «2845 €» y «0»
// flotando sueltas arriba, y el gris no significaba nada. Ahora: eje Y con tres marcas y
// su rejilla, escala redondeada a un número legible, barras estrechas (26 px), línea
// discontinua de la MEDIA del periodo —el contexto que convierte una barra en un juicio—
// y color con significado: onyx por defecto, rojo sólo en los meses que caen respecto al
// anterior. El lima no aparece: es marca y acción, no dato.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Button, Text } from '@/shared/ui';
import { AlertTriangle, ArrowUpRight, CalendarClock, TrendingDown, TrendingUp } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import type {
  ActivityItem,
  ActivityKind,
  BusinessDashboard,
  OverduePayment,
  RevenueTrendPoint,
  UpcomingRenewal,
} from '../api/contracts/business-dashboard.contract';
import type { DashboardViewProps } from './dashboard-view-props';

type DashDict = BusinessDict['dashboard'];

/** Alto del área de trazado del gráfico, en píxeles. Fijo: los % dentro de flex no resuelven. */
const PLOT_HEIGHT = 132;
/** Ancho de la columna del eje Y. Reservado también bajo los meses para que todo alinee. */
const AXIS_WIDTH = 56;

/** Formatea céntimos enteros a moneda local es-ES, sin decimales (importes de negocio). */
function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
}

/** Etiqueta corta del mes (YYYY-MM → «ene»). */
function monthLabel(month: string): string {
  const [year, mm] = month.split('-');
  const date = new Date(Number(year), Number(mm) - 1, 1);
  return date.toLocaleDateString('es-ES', { month: 'short' });
}

/** Entero con signo explícito («+1», «−2», «0»): el neto de cartera se lee por su signo. */
function signed(value: number): string {
  if (value === 0) return String(value);
  return `${value > 0 ? '+' : '−'}${Math.abs(value)}`;
}

/** Fecha corta de calendario («12 ago»). */
function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

/**
 * Techo «bonito» del eje Y: redondea hacia arriba a media década (150 000 para 128 500).
 * Sin esto la barra más alta toca el borde y el eje muestra un número ilegible.
 */
function niceCeil(value: number): number {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = magnitude / 2;
  return Math.ceil(value / step) * step;
}

/** Tiempo relativo compacto («hace 3 h»). Las abreviaturas vienen del diccionario. */
function relativeTime(iso: string, now: Date, t: DashDict): string {
  const minutes = Math.max(1, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (minutes < 60) return `${t.ago} ${minutes} ${t.minutes_abbr}`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${t.ago} ${hours} ${t.hours_abbr}`;
  return `${t.ago} ${Math.round(hours / 24)} ${t.days_abbr}`;
}

function activityLabel(kind: ActivityKind, t: DashDict): string {
  if (kind === 'signup') return t.act_signup;
  if (kind === 'payment') return t.act_payment;
  if (kind === 'churn') return t.act_churn;
  if (kind === 'plan_change') return t.act_plan_change;
  if (kind === 'invoice_sent') return t.act_invoice_sent;
  return t.act_trial_started;
}

/**
 * Color del punto de cada evento del registro. Sólo se tiñen los dos que mueven la aguja
 * en direcciones opuestas: un alta (verde) y una baja (rojo). El resto es rutina.
 */
function activityDot(kind: ActivityKind): string {
  if (kind === 'signup') return 'var(--color-success)';
  if (kind === 'churn') return 'var(--color-danger)';
  return 'var(--color-label)';
}

export function DashboardView({
  data,
  loading,
  error,
  remindingPaymentId,
  remindedPaymentIds,
  remindError,
  onRemindPayment,
}: DashboardViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).dashboard;
  // Reloj congelado al montar: si cada fila llamara a `new Date()` los «hace 3 h» de la
  // misma pantalla podrían discrepar entre sí.
  const [now] = useState(() => new Date());

  return (
    <div
      data-page-id="PAGE-R029-business-dashboard"
      data-figma-frame="R029"
      className="mx-auto flex w-full max-w-[1440px] flex-col gap-4"
    >
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            {t.title}
          </h2>
          <Text size="sm" tone="muted">
            {t.subtitle}
          </Text>
        </div>
        <nav className="flex items-center gap-2">
          <Button asChild eventId="business.dashboard.clients.open" variant="secondary" size="sm">
            <Link href={ROUTES.app.business.clients()}>{t.go_clients}</Link>
          </Button>
          <Button asChild eventId="business.dashboard.billing.open" variant="ghost" size="sm">
            <Link href={ROUTES.app.business.billing()}>{t.overdue_all}</Link>
          </Button>
        </nav>
      </header>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <Notice>{t.error}</Notice>
      ) : !data ? (
        <Notice>{t.empty}</Notice>
      ) : (
        <>
          {/* Fila 1 — el pulso a la izquierda, el movimiento de cartera que lo explica al lado. */}
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_332px]">
            <PulseCard data={data} t={t} />
            <PortfolioCard data={data} t={t} />
          </div>

          {/* Fila 2 — el trabajo pendiente. Es lo que antes era medio folio en blanco.
              `items-stretch` (por defecto en grid) iguala el alto de las tres tarjetas y
              cada una ancla su enlace de salida abajo con `mt-auto`: el borde inferior de
              la banda queda recto en vez de dentado. */}
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)_minmax(0,0.98fr)]">
            <OverdueCard
              payments={data.overduePayments}
              currency={data.currency}
              t={t}
              remindingPaymentId={remindingPaymentId}
              remindedPaymentIds={remindedPaymentIds}
              remindError={remindError}
              onRemindPayment={onRemindPayment}
            />
            <RenewalsCard renewals={data.upcomingRenewals} currency={data.currency} t={t} />
            <ActivityCard items={data.recentActivity} currency={data.currency} now={now} t={t} />
          </div>
        </>
      )}
    </div>
  );
}

// ─── Piezas compartidas ────────────────────────────────────────────────────

/** Tarjeta base de la pantalla. Un solo tratamiento para que todo se lea como una familia. */
function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        'flex flex-col gap-3 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4',
        className,
      )}
    >
      {children}
    </section>
  );
}

/** Cabecera de tarjeta: título a la izquierda, apunte discreto a la derecha. */
function CardHead({ title, hint }: { title: string; hint?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h3 className="text-[13px] font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
        {title}
      </h3>
      {hint ? <span className="text-2xs text-[color:var(--color-label)]">{hint}</span> : null}
    </div>
  );
}

/** Rótulo de dato: mono, versalitas, gris. Se dice una vez y no compite con la cifra. */
function DataLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]',
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * Enlace de salida al pie de una tarjeta. `mt-auto` lo pega abajo, que es lo que iguala
 * visualmente las tres tarjetas de la banda inferior aunque tengan distinto contenido.
 */
function CardLink({
  href,
  eventId,
  children,
}: {
  href: string;
  eventId: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      data-event-id={eventId}
      className="mt-auto inline-flex items-center gap-1 self-start pt-1 text-2xs font-bold text-[color:var(--color-text-strong)] hover:underline"
    >
      {children}
      <ArrowUpRight size={12} aria-hidden />
    </Link>
  );
}

/** Iniciales para el avatar de respaldo. */
function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)] text-3xs font-bold text-[color:var(--color-text-strong)]"
    >
      {initials(name)}
    </span>
  );
}

// ─── 1. Pulso: ingreso recurrente + serie de 12 meses ──────────────────────

function PulseCard({ data, t }: { data: BusinessDashboard; t: DashDict }) {
  const { currentCents, previousCents, activeSubscriptions } = data.recurringRevenue;
  const deltaPct =
    previousCents > 0 ? ((currentCents - previousCents) / previousCents) * 100 : null;
  const isDown = deltaPct !== null && deltaPct < 0;

  return (
    <Card className="gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <DataLabel>{t.mrr_title}</DataLabel>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-[family-name:var(--font-display)] text-[40px] font-extrabold leading-none tracking-tight text-[color:var(--color-text-strong)]">
              {formatMoney(currentCents, data.currency)}
            </span>
            {deltaPct !== null && (
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold"
                style={{
                  // El color lo pone el DATO: sube verde, baja rojo. Nada más se tiñe.
                  color: isDown ? 'var(--color-danger)' : 'var(--color-success)',
                  borderColor: isDown ? 'var(--color-danger)' : 'var(--color-success)',
                }}
              >
                {isDown ? <TrendingDown size={13} /> : <TrendingUp size={13} />}
                {`${isDown ? '−' : '+'}${Math.abs(deltaPct).toLocaleString('es-ES', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })} %`}
              </span>
            )}
          </div>
          <Text size="xs" tone="muted">
            {`${activeSubscriptions} ${t.mrr_subs} · ${formatMoney(previousCents, data.currency)} ${t.vs_previous}`}
          </Text>
        </div>
        <Text size="xs" tone="muted" className="max-w-[240px] text-right">
          {t.mrr_hint}
        </Text>
      </div>

      <div className="flex items-baseline justify-between gap-3 border-t border-[color:var(--color-border-soft)] pt-3">
        <h3 className="text-[13px] font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
          {t.trend_title}
        </h3>
        <span className="flex items-center gap-3 text-2xs text-[color:var(--color-label)]">
          <span className="flex items-center gap-1.5">
            <span
              aria-hidden
              className="size-1.5 rounded-full"
              style={{ background: 'var(--color-danger)' }}
            />
            {t.trend_down}
          </span>
          {t.trend_hint}
        </span>
      </div>

      {data.revenueTrend.length === 0 ? (
        <Text size="sm" tone="muted">
          {t.empty_trend}
        </Text>
      ) : (
        <RevenueChart points={data.revenueTrend} currency={data.currency} t={t} />
      )}
    </Card>
  );
}

/**
 * Columnas de facturación mensual con eje, rejilla y línea de media.
 *
 * Las alturas van en PÍXELES sobre una caja de alto fijo: con porcentajes dentro de un
 * flex sin altura definida las barras no se pintan (ese fue el bug original).
 */
function RevenueChart({
  points,
  currency,
  t,
}: {
  points: RevenueTrendPoint[];
  currency: string;
  t: DashDict;
}) {
  const top = niceCeil(Math.max(...points.map((p) => p.amountCents)));
  const average = Math.round(points.reduce((acc, p) => acc + p.amountCents, 0) / points.length);
  const averagePct = Math.min(96, (average / top) * 100);
  const lastMonth = points[points.length - 1]?.month;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-3">
        {/* Eje Y: tres marcas. Con dos no se lee la escala; con seis, ruido. */}
        <div
          className="relative shrink-0"
          style={{ height: PLOT_HEIGHT, width: AXIS_WIDTH }}
          aria-hidden
        >
          {[1, 0.5, 0].map((ratio) => (
            <span
              key={ratio}
              className="absolute right-0 -translate-y-1/2 text-2xs tabular-nums text-[color:var(--color-label)]"
              style={{ top: `${(1 - ratio) * 100}%` }}
            >
              {formatMoney(top * ratio, currency)}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1" style={{ height: PLOT_HEIGHT }}>
          {/* Rejilla: la línea de base marcada, las intermedias apenas insinuadas. */}
          {[0, 50].map((topPct) => (
            <span
              key={topPct}
              aria-hidden
              className="absolute inset-x-0 border-t border-dotted border-[color:var(--color-border)]"
              style={{ top: `${topPct}%` }}
            />
          ))}
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0 border-t border-[color:var(--color-border)]"
          />

          {/* Media del periodo: el listón contra el que se juzga cada barra. */}
          <span
            aria-hidden
            className="absolute inset-x-0 border-t border-dashed border-[color:var(--color-text-faint)]"
            style={{ bottom: `${averagePct}%` }}
          />
          <span
            className="absolute right-0 z-10 rounded-[4px] bg-[color:var(--color-surface)] px-1 text-2xs font-semibold text-[color:var(--color-text-faint)]"
            style={{ bottom: `calc(${averagePct}% + 2px)` }}
          >
            {`${t.trend_average} ${formatMoney(average, currency)}`}
          </span>

          <div className="absolute inset-0 flex items-end gap-1.5">
            {points.map((point, index) => {
              const previous = index > 0 ? points[index - 1] : undefined;
              const down = previous !== undefined && point.amountCents < previous.amountCents;
              const height = Math.max(2, Math.round((point.amountCents / top) * PLOT_HEIGHT));
              return (
                <div key={point.month} className="flex min-w-0 flex-1 justify-center">
                  <span
                    className="w-full max-w-[26px] rounded-t-[3px]"
                    style={{
                      height,
                      background: down ? 'var(--color-danger)' : 'var(--color-text-strong)',
                    }}
                    title={`${monthLabel(point.month)} · ${formatMoney(point.amountCents, currency)}`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Eje X. Mismo hueco de eje a la izquierda para que los meses caigan bajo su barra. */}
      <div className="flex gap-3">
        <span className="shrink-0" style={{ width: AXIS_WIDTH }} />
        <div className="flex min-w-0 flex-1 gap-1.5">
          {points.map((point) => (
            <span
              key={point.month}
              className={cn(
                'min-w-0 flex-1 truncate text-center text-2xs font-semibold uppercase',
                point.month === lastMonth
                  ? 'text-[color:var(--color-text-strong)]'
                  : 'text-[color:var(--color-label)]',
              )}
            >
              {monthLabel(point.month)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── 2. Cartera: altas, bajas y el resto de cifras del mes ─────────────────

function PortfolioCard({ data, t }: { data: BusinessDashboard; t: DashDict }) {
  const { newThisMonth, churnedThisMonth, trialsOpen } = data.clientFlow;
  const net = newThisMonth - churnedThisMonth;

  const rows: { label: string; value: string }[] = [
    { label: t.stat_active_clients, value: String(data.activeClients) },
    { label: t.flow_trials, value: String(trialsOpen) },
    { label: t.stat_monthly_revenue, value: formatMoney(data.monthlyRevenueCents, data.currency) },
    {
      label: t.stat_pending,
      value: `${formatMoney(data.pendingAmountCents, data.currency)} · ${data.pendingInvoices} ${t.stat_pending_invoices}`,
    },
    { label: t.stat_sessions_week, value: String(data.sessionsThisWeek) },
  ];

  return (
    <Card>
      <div className="grid grid-cols-3 gap-2">
        <FlowFigure label={t.flow_new} value={`+${newThisMonth}`} tone="var(--color-success)" />
        <FlowFigure
          label={t.flow_churned}
          value={`−${churnedThisMonth}`}
          tone="var(--color-danger)"
        />
        <FlowFigure label={t.flow_net} value={signed(net)} />
      </div>

      <dl className="flex flex-col divide-y divide-[color:var(--color-border-soft)] border-t border-[color:var(--color-border-soft)]">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 py-2">
            <dt className="text-xs text-[color:var(--color-text-muted)]">{row.label}</dt>
            <dd className="text-right text-[13px] font-bold tabular-nums text-[color:var(--color-text-strong)]">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/** Cifra de movimiento de cartera. El tono sólo se aplica donde el signo significa algo. */
function FlowFigure({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-[10px] bg-[color:var(--color-surface-inset)] px-3 py-2">
      <span
        className="font-[family-name:var(--font-display)] text-[22px] font-extrabold leading-none tabular-nums"
        style={{ color: tone ?? 'var(--color-text-strong)' }}
      >
        {value}
      </span>
      <span className="text-3xs leading-tight text-[color:var(--color-text-muted)]">{label}</span>
    </div>
  );
}

// ─── 3a. Cobros vencidos (accionable) ──────────────────────────────────────

function OverdueCard({
  payments,
  currency,
  t,
  remindingPaymentId,
  remindedPaymentIds,
  remindError,
  onRemindPayment,
}: {
  payments: OverduePayment[];
  currency: string;
  t: DashDict;
} & Pick<
  DashboardViewProps,
  'remindingPaymentId' | 'remindedPaymentIds' | 'remindError' | 'onRemindPayment'
>) {
  const total = payments.reduce((acc, p) => acc + p.amountCents, 0);

  return (
    <Card>
      <CardHead
        title={t.overdue_title}
        hint={
          payments.length > 0 ? (
            <strong
              className="font-bold tabular-nums"
              style={{ color: 'var(--color-danger)' }}
            >{`${formatMoney(total, currency)} ${t.overdue_total}`}</strong>
          ) : undefined
        }
      />

      {remindError && (
        <p
          role="alert"
          className="rounded-[8px] px-2 py-1.5 text-xs"
          style={{
            background: 'var(--color-danger-soft)',
            color: 'var(--color-danger)',
          }}
        >
          {t.overdue_remind_error}
        </p>
      )}

      {payments.length === 0 ? (
        <EmptyLine>{t.overdue_empty}</EmptyLine>
      ) : (
        <ul className="flex flex-col divide-y divide-[color:var(--color-border-soft)]">
          {payments.map((payment) => {
            const done = remindedPaymentIds.includes(payment.id);
            return (
              <li key={payment.id} className="flex items-center gap-2.5 py-2.5 first:pt-0">
                <Avatar name={payment.clientName} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[13px] font-bold leading-tight text-[color:var(--color-text-strong)]">
                    {payment.clientName}
                  </span>
                  <span className="flex items-center gap-1 text-2xs leading-tight text-[color:var(--color-text-muted)]">
                    <AlertTriangle size={11} style={{ color: 'var(--color-danger)' }} aria-hidden />
                    <span
                      style={{ color: 'var(--color-danger)' }}
                      className="font-semibold"
                    >{`${payment.daysOverdue} ${t.overdue_days}`}</span>
                    {`· ${payment.invoiceRef}`}
                  </span>
                </div>
                <span className="shrink-0 text-right text-[13px] font-extrabold tabular-nums text-[color:var(--color-text-strong)]">
                  {formatMoney(payment.amountCents, currency)}
                </span>
                <Button
                  eventId="business.dashboard.payment.remind"
                  eventProps={{ paymentId: payment.id }}
                  variant={done ? 'ghost' : 'secondary'}
                  size="sm"
                  loading={remindingPaymentId === payment.id}
                  disabled={done}
                  className="shrink-0"
                  onClick={() => onRemindPayment(payment)}
                >
                  {done
                    ? t.overdue_remind_sent
                    : payment.remindedAtUtc
                      ? t.overdue_reminded
                      : t.overdue_remind}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      <CardLink href={ROUTES.app.business.billing()} eventId="business.dashboard.billing.open">
        {t.overdue_all}
      </CardLink>
    </Card>
  );
}

// ─── 3b. Próximas renovaciones ─────────────────────────────────────────────

function RenewalsCard({
  renewals,
  currency,
  t,
}: {
  renewals: UpcomingRenewal[];
  currency: string;
  t: DashDict;
}) {
  return (
    <Card>
      <CardHead title={t.renewals_title} hint={t.renewals_hint} />
      {renewals.length === 0 ? (
        <EmptyLine>{t.renewals_empty}</EmptyLine>
      ) : (
        <ul className="flex flex-col divide-y divide-[color:var(--color-border-soft)]">
          {renewals.map((renewal) => (
            <li key={renewal.id} className="flex items-center gap-2.5 py-2.5 first:pt-0">
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)]"
              >
                <CalendarClock size={14} className="text-[color:var(--color-text-muted)]" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[13px] font-bold leading-tight text-[color:var(--color-text-strong)]">
                  {renewal.clientName}
                </span>
                <span className="truncate text-2xs leading-tight text-[color:var(--color-text-muted)]">
                  {renewal.plan}
                </span>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <span className="text-[13px] font-extrabold tabular-nums text-[color:var(--color-text-strong)]">
                  {formatMoney(renewal.amountCents, currency)}
                </span>
                <span className="text-2xs tabular-nums text-[color:var(--color-text-muted)]">
                  {`${shortDate(renewal.renewsOnUtc)} · ${renewal.daysUntil} ${t.days_abbr}`}
                </span>
              </div>
              <span
                className="w-[76px] shrink-0 text-right text-3xs font-semibold uppercase leading-tight"
                style={{
                  // Sólo se colorea lo que exige una llamada: la renovación en riesgo.
                  color: renewal.atRisk
                    ? 'var(--color-danger)'
                    : renewal.autoRenew
                      ? 'var(--color-label)'
                      : 'var(--color-warn)',
                }}
              >
                {renewal.atRisk
                  ? t.renewals_at_risk
                  : renewal.autoRenew
                    ? t.renewals_auto
                    : t.renewals_manual}
              </span>
            </li>
          ))}
        </ul>
      )}
      <CardLink href={ROUTES.app.business.clients()} eventId="business.dashboard.clients.open">
        {t.go_clients}
      </CardLink>
    </Card>
  );
}

// ─── 3c. Actividad reciente ────────────────────────────────────────────────

function ActivityCard({
  items,
  currency,
  now,
  t,
}: {
  items: ActivityItem[];
  currency: string;
  now: Date;
  t: DashDict;
}) {
  return (
    <Card>
      <CardHead title={t.activity_title} hint={t.activity_hint} />
      {items.length === 0 ? (
        <EmptyLine>{t.activity_empty}</EmptyLine>
      ) : (
        <ol className="flex flex-col divide-y divide-[color:var(--color-border-soft)]">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-2.5 py-2 first:pt-0">
              <span
                aria-hidden
                className="size-1.5 shrink-0 rounded-full"
                style={{ background: activityDot(item.kind) }}
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-xs font-bold leading-tight text-[color:var(--color-text-strong)]">
                  {`${activityLabel(item.kind, t)} · ${item.clientName}`}
                </span>
                {item.detail !== null && (
                  <span className="truncate text-2xs leading-tight text-[color:var(--color-text-muted)]">
                    {item.detail}
                  </span>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end">
                {item.amountCents !== null && (
                  <span className="text-xs font-bold tabular-nums text-[color:var(--color-text-strong)]">
                    {formatMoney(item.amountCents, currency)}
                  </span>
                )}
                <span className="text-2xs text-[color:var(--color-label)]">
                  {relativeTime(item.atUtc, now, t)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
      <CardLink href={ROUTES.app.business.reports()} eventId="business.dashboard.reports.open">
        {t.activity_all}
      </CardLink>
    </Card>
  );
}

// ─── Estados ───────────────────────────────────────────────────────────────

function EmptyLine({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-[10px] border border-dashed border-[color:var(--color-border)] px-3 py-6 text-center text-xs text-[color:var(--color-text-muted)]">
      {children}
    </p>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_332px]">
        <div className="h-[320px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
        <div className="h-[320px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-[240px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]"
          />
        ))}
      </div>
    </div>
  );
}
