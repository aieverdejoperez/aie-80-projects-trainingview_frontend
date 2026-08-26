'use client';

// figma-frame: /business/dashboard
// dashboard-view.tsx — visual PURO del RESUMEN de negocio. Recibe DashboardViewProps;
// NO importa runtime de api/ (B8, sólo type-only del contrato).
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ PREGUNTA CONTESTA LA PANTALLA
// ─────────────────────────────────────────────────────────────────────────────
//
// Las dos versiones anteriores contestaban «¿cómo va el mes?». Ninguna contestaba la que un
// autónomo se hace de verdad al abrir esto: «¿A QUIÉN tengo que cobrar, CUÁNTO, CUÁNDO y
// POR QUÉ MÉTODO?». Y no era un problema de maquetación: no existía el modelo. Ahora existe
// (features/business/subscriptions), y la pantalla se ordena alrededor de esa pregunta:
//
//   1. LA CAJA DEL MES — cuánto se espera, cuánto ha entrado ya y cuánto queda. Es la cifra
//      héroe (una sola en toda la vista) con su medidor. Debajo, la serie de 12 meses, que
//      es el CONTEXTO de esa cifra, no otra pantalla.
//   2. EL MOTOR — el ingreso recurrente, CÓMO se cobra (domiciliación / tarjeta /
//      transferencia) y el movimiento de cartera que lo explica. Columna estrecha: es
//      consulta, no decisión.
//   3. EL TRABAJO DE HOY — tres listas con nombre y apellidos: lo que se va a cobrar en los
//      próximos días, lo que está vencido (con botón de reclamar) y los medios de pago rotos
//      que van a hacer fallar un cargo. Esto es la pantalla; lo de arriba es el marco.
//   4. EL REGISTRO — a lo ancho, denso, lo último que ha movido el negocio.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL GRÁFICO (decisiones tomadas con la skill `dataviz` delante)
// ─────────────────────────────────────────────────────────────────────────────
//
// Antes eran barras negras con una roja. Los problemas, por orden de gravedad:
//
//  · EL ROJO NO SIGNIFICABA NADA. Teñía «mes por debajo del anterior», que no es un estado
//    malo: un trimestral cobrado en marzo hace que abril baje sin que nada vaya mal. Un
//    color de estado (danger) usado para identidad de serie es exactamente lo que la skill
//    llama colisión: el rojo queda reservado para lo que ESTÁ mal —aquí, lo vencido.
//  · UNA SOLA MEDIDA NO NECESITA DOS COLORES. Con una serie, la forma correcta es un hue y
//    ÉNFASIS sobre el punto que importa. Aquí ese punto es el mes en curso, que es una
//    PREVISIÓN: se pinta en el mismo verde pero en lavado, con su tapa sólida y su etiqueta,
//    para que nadie compare medio mes contra doce meses cerrados (era el error silencioso
//    de la versión anterior: agosto salía como una barra más y parecía una caída).
//  · LA REJILLA ERA PUNTEADA. El punteado lee como «umbral» y aquí sólo era rejilla. Ahora
//    filetes sólidos de 1 px, un paso por encima del fondo. El ÚNICO trazo discontinuo de la
//    pantalla es la media del periodo, que sí es un listón contra el que se juzga.
//  · La media se calcula sobre los meses CERRADOS. Meter el mes a medias en la media la
//    hunde y convierte el listón en ruido.
//
// EL COLOR, en una app cuya doctrina es la sobriedad: una sola tinta de dato, `--color-olive`
// (#556500, 6,47:1 sobre blanco — comprobado con el validador de la skill). Es el verde de
// marca en su paso legible, el mismo que Inicio usa para las cifras de negocio, así que las
// dos pantallas hablan igual. El lima NO aparece como relleno: es marca y acción, no dato.
// El rojo, el ámbar y el verde de estado sólo aparecen donde el dato ES un estado, y siempre
// con icono y rótulo al lado — nunca color a secas.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Button, KpiStrip, Text } from '@/shared/ui';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Building2,
  CreditCard,
  Landmark,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import type {
  ActivityItem,
  ActivityKind,
  BusinessDashboard,
  Collections,
  OverduePayment,
  PaymentIssue,
  PaymentIssueKind,
  RevenueTrendPoint,
  UpcomingCharge,
} from '../api/contracts/business-dashboard.contract';
import type { DashboardViewProps } from './dashboard-view-props';

type DashDict = BusinessDict['dashboard'];
type PaymentMethod = UpcomingCharge['method'];

/** Alto del área de trazado, en píxeles. Fijo: los % dentro de flex no resuelven. */
const PLOT_HEIGHT = 148;
/** Ancho de la columna del eje Y. Reservado también bajo los meses para que todo alinee. */
const AXIS_WIDTH = 58;
/** Grosor máximo de columna (tope de la skill: nunca llenar el hueco, el aire es del dato). */
const BAR_MAX_WIDTH = 24;

/** La única tinta de DATO de la pantalla. Todo lo demás es tinta de texto o de estado. */
const INK = 'var(--color-olive)';
/** Lavado de la misma tinta para el mes que aún no ha cerrado (énfasis por contraste). */
const INK_WASH = 'color-mix(in oklch, var(--color-olive) 28%, var(--color-surface))';

/**
 * Cargos que se listan. La cabecera da el total a 30 días, pero la LISTA es una tarea, y una
 * tarea de nueve líneas deja de leerse. Con seis se cubre la quincena siguiente —el horizonte
 * en el que un cobro todavía se puede arreglar— y, de paso, la tarjeta deja de ser el doble
 * de alta que sus dos vecinas, que era lo que abría medio palmo de blanco al lado.
 */
const VISIBLE_UPCOMING = 6;

// ─── Formato ───────────────────────────────────────────────────────────────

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
  return new Date(Number(year), Number(mm) - 1, 1).toLocaleDateString('es-ES', {
    month: 'short',
  });
}

/** Nombre largo del mes en curso, para el rótulo de la caja («agosto»). */
function monthName(month: string): string {
  const [year, mm] = month.split('-');
  return new Date(Number(year), Number(mm) - 1, 1).toLocaleDateString('es-ES', {
    month: 'long',
  });
}

/** Entero con signo explícito («+1», «−2», «0»): el neto de cartera se lee por su signo. */
function signed(value: number): string {
  if (value === 0) return String(value);
  return `${value > 0 ? '+' : '−'}${Math.abs(value)}`;
}

/** Fecha corta de calendario («12 ago»). */
function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

/**
 * Techo «bonito» del eje Y: redondea hacia arriba a media década (1.500 € para 1.285 €).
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

/** «hoy» / «mañana» / «en 5 d»: un número de días suelto no se lee, una fecha cercana sí. */
function whenLabel(daysUntil: number, t: DashDict): string {
  if (daysUntil <= 0) return t.due_today;
  if (daysUntil === 1) return t.due_tomorrow;
  return `${t.due_in} ${daysUntil} ${t.days_abbr}`;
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
 * Color del punto de cada evento del registro. Sólo se tiñen los dos que mueven la aguja en
 * direcciones opuestas: un alta (verde) y una baja (rojo). El resto es rutina y va en gris.
 */
function activityDot(kind: ActivityKind): string {
  if (kind === 'signup') return 'var(--color-success)';
  if (kind === 'churn') return 'var(--color-danger)';
  return 'var(--color-label)';
}

function methodLabel(method: PaymentMethod, t: DashDict): string {
  if (method === 'direct_debit') return t.method_direct_debit;
  if (method === 'card') return t.method_card;
  if (method === 'transfer') return t.method_transfer;
  return t.method_cash;
}

/**
 * Icono por método de cobro. El icono hace el trabajo que en otra app haría un color: aquí
 * hay cuatro métodos y teñirlos de cuatro tintas sería justo el arcoíris que la doctrina de
 * sobriedad prohíbe (y que la skill descarta por CVD a partir de la cuarta serie).
 */
function MethodIcon({ method, className }: { method: PaymentMethod; className?: string }) {
  const size = 13;
  if (method === 'direct_debit') return <Landmark size={size} className={className} aria-hidden />;
  if (method === 'card') return <CreditCard size={size} className={className} aria-hidden />;
  if (method === 'transfer') return <Building2 size={size} className={className} aria-hidden />;
  return <Banknote size={size} className={className} aria-hidden />;
}

function issueLabel(kind: PaymentIssueKind, t: DashDict): string {
  if (kind === 'returned_debit') return t.issue_returned_debit;
  if (kind === 'card_expired') return t.issue_card_expired;
  if (kind === 'card_expiring') return t.issue_card_expiring;
  return t.issue_missing_method;
}

/**
 * Gravedad de la incidencia → tono. Sólo dos niveles: lo que YA ha roto un cobro (rojo) y lo
 * que lo romperá si nadie lo toca (ámbar). Ambos llevan icono y rótulo: el color nunca va
 * solo.
 */
function issueTone(kind: PaymentIssueKind): string {
  return kind === 'card_expiring' ? 'var(--color-warn)' : 'var(--color-danger)';
}

// ─── Pantalla ──────────────────────────────────────────────────────────────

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
  // Reloj congelado al montar: si cada fila llamara a `new Date()` los «hace 3 h» de la misma
  // pantalla podrían discrepar entre sí.
  const [now] = useState(() => new Date());

  return (
    <div
      data-page-id="PAGE-R029-business-dashboard"
      data-figma-frame="R029"
      className="mx-auto flex w-full max-w-[1440px] flex-col gap-3"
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
            <Link href={ROUTES.app.business.billing()}>{t.go_billing}</Link>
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
          {/* Fila 1 — la caja del mes (con su historia) y el motor que la produce. */}
          <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_352px]">
            <CashCard data={data} t={t} />
            <EngineCard data={data} t={t} />
          </div>

          {/* Fila 2 — el trabajo de hoy, con nombre y apellidos. `items-stretch` (por defecto
              en grid) iguala el alto y cada tarjeta ancla su enlace de salida abajo con
              `mt-auto`: el borde inferior de la banda queda recto en vez de dentado. */}
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <UpcomingCard
              charges={data.collections.upcoming}
              currency={data.currency}
              scheduledCents={data.collections.scheduledCents}
              t={t}
            />
            <OverdueCard
              payments={data.overduePayments}
              overdueCents={data.collections.overdueCents}
              currency={data.currency}
              t={t}
              remindingPaymentId={remindingPaymentId}
              remindedPaymentIds={remindedPaymentIds}
              remindError={remindError}
              onRemindPayment={onRemindPayment}
            />
            <IssuesCard issues={data.collections.issues} currency={data.currency} now={now} t={t} />
          </div>

          {/* Fila 3 — el registro, a lo ancho y denso. */}
          <ActivityCard items={data.recentActivity} currency={data.currency} now={now} t={t} />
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

/**
 * Rótulo de dato: mono, versalitas, gris. Mismo tratamiento que la cabecera de columna del
 * roster de Atletas (`ColLabel`), para que las dos pantallas de trabajo se lean igual.
 */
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
 * visualmente las tarjetas de una banda aunque tengan distinto contenido.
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

// ─── 1. La caja del mes: cifra héroe + medidor + serie ─────────────────────

function CashCard({ data, t }: { data: BusinessDashboard; t: DashDict }) {
  const { collections, currency } = data;
  const collectedPct =
    collections.expectedCents > 0
      ? Math.round((collections.collectedCents / collections.expectedCents) * 100)
      : 0;

  return (
    <Card className="gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <DataLabel>{`${t.cash_title} ${monthName(data.month)}`}</DataLabel>
          {/* Cifra HÉROE: la única de la pantalla a este tamaño. Figuras proporcionales (sin
              tabular-nums): a 44 px las cifras de ancho fijo se ven sueltas. */}
          <span className="font-[family-name:var(--font-display)] text-[44px] font-extrabold leading-none tracking-tight text-[color:var(--color-text-strong)]">
            {formatMoney(collections.expectedCents, currency)}
          </span>
          <Text size="xs" tone="muted">
            {t.cash_hint}
          </Text>
        </div>

        {/* Las tres cifras que descomponen la previsión. ERAN tres columnas sueltas de `flex
            gap-5` sin caja: tres cifras del mismo rango pegadas al canto derecho de la
            tarjeta, sin nada que dijera dónde acaba una y empieza la siguiente más que el
            hueco. La banda compartida les pone el marco y los filetes que ya tienen las
            cifras de Inicio y de Rendimiento, y de paso el rótulo micro con el mismo peso.
            Se cae el oliva de lo cobrado —era tinta de módulo sobre una cifra que no es una
            alerta— y se queda el rojo de lo vencido, que sí lo es. */}
        <KpiStrip
          className="shrink-0 max-w-full"
          ariaLabel={`${t.cash_title} ${monthName(data.month)}`}
          items={[
            {
              key: 'collected',
              label: t.cash_collected,
              value: formatMoney(collections.collectedCents, currency),
            },
            {
              key: 'scheduled',
              label: t.cash_scheduled,
              value: formatMoney(collections.scheduledCents, currency),
            },
            {
              key: 'overdue',
              label: t.cash_overdue,
              value:
                collections.overdueCents > 0 ? (
                  <span style={{ color: 'var(--color-danger)' }}>
                    {formatMoney(collections.overdueCents, currency)}
                  </span>
                ) : (
                  formatMoney(collections.overdueCents, currency)
                ),
            },
          ]}
        />
      </div>

      <CollectionMeter collections={collections} pct={collectedPct} t={t} />

      <div className="flex items-baseline justify-between gap-3 border-t border-[color:var(--color-border-soft)] pt-3">
        <h3 className="text-[13px] font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
          {t.trend_title}
        </h3>
        <span className="text-2xs text-[color:var(--color-label)]">{t.trend_hint}</span>
      </div>

      {data.revenueTrend.length === 0 ? (
        <Text size="sm" tone="muted">
          {t.empty_trend}
        </Text>
      ) : (
        <RevenueChart points={data.revenueTrend} currency={currency} t={t} />
      )}
    </Card>
  );
}

/**
 * Medidor de cobro: cuánto de lo previsto ha entrado ya.
 *
 * La pista es un paso CLARO de la misma rampa (`--color-primary-soft`, el lima al 8 %) y no
 * un gris cualquiera: así el «vacío» se lee como parte de la misma magnitud y no como otra
 * cosa. El relleno lleva su porcentaje escrito al lado — a día 7 de mes el medidor está casi
 * vacío y sin la cifra eso parece un fallo de pintado en vez de lo que es: que aún no ha
 * llegado el grueso de los cargos.
 */
function CollectionMeter({
  collections,
  pct,
  t,
}: {
  collections: Collections;
  pct: number;
  t: DashDict;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div
        className="relative h-2.5 w-full overflow-hidden rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-primary-soft)]"
        role="meter"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t.meter_label}
      >
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            width: `${Math.max(collections.collectedCents > 0 ? 2 : 0, pct)}%`,
            background: INK,
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-[color:var(--color-text-muted)]">
        <span className="font-bold tabular-nums" style={{ color: INK }}>
          {`${pct} % ${t.meter_collected}`}
        </span>
        <span className="text-[color:var(--color-label)]">{t.meter_hint}</span>
      </div>
    </div>
  );
}

/**
 * Facturación mensual: UNA serie, UNA tinta, énfasis en el mes que aún no ha cerrado.
 *
 * Las alturas van en PÍXELES sobre una caja de alto fijo: con porcentajes dentro de un flex
 * sin altura definida las barras no se pintan (ése fue el bug original de esta pantalla).
 *
 * Debajo del gráfico va su gemela en tabla, oculta a la vista pero no al lector de pantalla:
 * ningún valor queda encerrado en un color o en un hover.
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
  // La media se calcula sobre los meses CERRADOS: incluir el mes a medias la hunde y
  // convierte el listón en ruido.
  const closed = points.filter((p) => !p.partial);
  const average =
    closed.length > 0
      ? Math.round(closed.reduce((acc, p) => acc + p.amountCents, 0) / closed.length)
      : 0;
  const averagePct = Math.min(94, (average / top) * 100);

  return (
    <figure className="m-0 flex flex-col gap-1.5">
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
          {/* Rejilla: filetes SÓLIDOS de 1 px, un paso por encima del fondo. El punteado se
              fue a propósito: lee como umbral, y aquí sólo es rejilla. */}
          {[0, 50].map((topPct) => (
            <span
              key={topPct}
              aria-hidden
              className="absolute inset-x-0 border-t border-[color:var(--color-border-soft)]"
              style={{ top: `${topPct}%` }}
            />
          ))}
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0 border-t border-[color:var(--color-border)]"
          />

          {/* Media del periodo: el ÚNICO trazo discontinuo de la pantalla, porque sí es un
              listón contra el que se juzga cada mes. */}
          <span
            aria-hidden
            className="absolute inset-x-0 border-t border-dashed border-[color:var(--color-text-faint)]"
            style={{ bottom: `${averagePct}%` }}
          />
          {/* La etiqueta va a la IZQUIERDA: la serie es creciente, así que a la derecha el
              listón cruza por encima de las barras altas y el chip las tapaba (justo la del
              mes en curso). A la izquierda las barras quedan por debajo de la media y el
              hueco está limpio. */}
          <span
            className="absolute left-0 z-10 rounded-[4px] bg-[color:var(--color-surface)] pr-1 text-2xs font-semibold text-[color:var(--color-text-faint)]"
            style={{ bottom: `calc(${averagePct}% + 2px)` }}
          >
            {`${t.trend_average} ${formatMoney(average, currency)}`}
          </span>

          <div className="absolute inset-0 flex items-end gap-1.5">
            {points.map((point) => {
              const height = Math.max(2, Math.round((point.amountCents / top) * PLOT_HEIGHT));
              return (
                <div
                  key={point.month}
                  className="group relative flex min-w-0 flex-1 justify-center"
                >
                  {/* Etiqueta directa SÓLO sobre el mes en curso: la skill pide rotular con
                      cuentagotas, y el punto que cuenta la historia es la previsión. */}
                  {point.partial && (
                    <span
                      className="absolute z-10 -translate-y-full whitespace-nowrap text-2xs font-bold tabular-nums"
                      style={{ bottom: height + 4, color: INK }}
                    >
                      {formatMoney(point.amountCents, currency)}
                    </span>
                  )}
                  <span
                    className={cn(
                      'w-full rounded-t-[4px]',
                      // El mes abierto lleva su tapa sólida: el lavado solo se perdería.
                      point.partial && 'border-t-2',
                    )}
                    style={{
                      height,
                      maxWidth: BAR_MAX_WIDTH,
                      background: point.partial ? INK_WASH : INK,
                      borderTopColor: point.partial ? INK : undefined,
                    }}
                  />
                  {/* Capa de hover: la skill la pide por defecto en un gráfico HTML. No
                      sustituye a nada —el eje y la tabla gemela ya llevan los valores—, sólo
                      evita tener que estimar a ojo contra la rejilla. */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-[color:var(--color-text-strong)] px-2 py-1 text-2xs font-semibold tabular-nums text-[color:var(--color-surface)] group-hover:block"
                  >
                    {`${monthLabel(point.month)} · ${formatMoney(point.amountCents, currency)}${point.partial ? ` · ${t.trend_forecast}` : ''}`}
                  </span>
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
                point.partial
                  ? 'text-[color:var(--color-text-strong)]'
                  : 'text-[color:var(--color-label)]',
              )}
            >
              {monthLabel(point.month)}
            </span>
          ))}
        </div>
      </div>

      {/* Leyenda mínima: con una sola serie no hace falta caja de leyenda (el título dice qué
          se pinta); lo único que hay que declarar es qué significa la barra en lavado. */}
      <figcaption className="flex gap-3 text-2xs text-[color:var(--color-label)]">
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-2.5 w-2 rounded-[2px] border-t-2"
            style={{ background: INK_WASH, borderTopColor: INK }}
          />
          {t.trend_forecast}
        </span>
      </figcaption>

      {/* Gemela en tabla: todo valor es alcanzable sin depender del color ni del hover. */}
      <table className="sr-only">
        <caption>{t.trend_title}</caption>
        <thead>
          <tr>
            <th scope="col">{t.trend_col_month}</th>
            <th scope="col">{t.trend_col_amount}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.month}>
              <th scope="row">{`${monthLabel(point.month)}${point.partial ? ` (${t.trend_forecast})` : ''}`}</th>
              <td>{formatMoney(point.amountCents, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

// ─── 2. El motor: MRR, cómo se cobra y movimiento de cartera ───────────────

function EngineCard({ data, t }: { data: BusinessDashboard; t: DashDict }) {
  const { currentCents, previousCents, activeSubscriptions } = data.recurringRevenue;
  const { newThisMonth, churnedThisMonth, trialsOpen } = data.clientFlow;
  const { byMethod, automaticMrrCents, manualMrrCents } = data.collections;
  const deltaPct =
    previousCents > 0 ? ((currentCents - previousCents) / previousCents) * 100 : null;
  const isDown = deltaPct !== null && deltaPct < 0;
  const maxMethod = Math.max(1, ...byMethod.map((row) => row.monthlyCents));
  const net = newThisMonth - churnedThisMonth;

  return (
    <Card>
      <div className="flex flex-col gap-1">
        <DataLabel>{t.mrr_title}</DataLabel>
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-none tracking-tight text-[color:var(--color-text-strong)]">
            {formatMoney(currentCents, data.currency)}
          </span>
          {deltaPct !== null && (
            <span
              className="inline-flex items-center gap-1 text-xs font-bold"
              // El color lo pone el DATO: sube verde, baja rojo. Con flecha al lado: el
              // color nunca carga solo con el significado.
              style={{
                color: isDown ? 'var(--color-danger)' : 'var(--color-success)',
              }}
            >
              {isDown ? (
                <TrendingDown size={13} aria-hidden />
              ) : (
                <TrendingUp size={13} aria-hidden />
              )}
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

      {/* CÓMO cobras. Barras de una sola tinta y longitud = importe: colorear cada método de
          su color sería teñir por decorar (y a la cuarta tinta la skill ya no garantiza que
          se distingan). El método lo dice su icono y su nombre. */}
      <div className="flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
        <CardHead
          title={t.methods_title}
          hint={`${formatMoney(automaticMrrCents, data.currency)} ${t.methods_automatic}`}
        />
        {byMethod.length === 0 ? (
          <EmptyLine>{t.methods_empty}</EmptyLine>
        ) : (
          <ul className="flex flex-col gap-2">
            {byMethod.map((row) => (
              <li key={row.method} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-xs text-[color:var(--color-text)]">
                    <MethodIcon
                      method={row.method}
                      className="shrink-0 text-[color:var(--color-label)]"
                    />
                    <span className="truncate">{methodLabel(row.method, t)}</span>
                    <span className="shrink-0 text-2xs text-[color:var(--color-label)]">
                      {`· ${row.subscriptions}`}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-[color:var(--color-text-strong)]">
                    {formatMoney(row.monthlyCents, data.currency)}
                  </span>
                </div>
                <span
                  aria-hidden
                  className="h-1.5 rounded-full"
                  style={{
                    width: `${Math.max(3, (row.monthlyCents / maxMethod) * 100)}%`,
                    background: INK,
                  }}
                />
              </li>
            ))}
          </ul>
        )}
        <Text size="xs" tone="muted">
          {`${formatMoney(manualMrrCents, data.currency)} ${t.methods_manual}`}
        </Text>
      </div>

      {/* Movimiento de cartera: lo que EXPLICA que el recurrente suba o baje.
          Estas tres NO pasan a la banda de indicadores compartida, y es por el ancho: esta
          tarjeta vive en la columna de 352 px de la fila 1 (`xl:grid-cols-[…_352px]`), que
          con el `p-4` deja ~320 útiles, y la banda pide 148 px de suelo por celda → 444 para
          tres. «Neto» quedaría fuera de vista en todo escritorio y sin barra de scroll que lo
          avise. Deslizar es lo correcto cuando lo estrecho es la VENTANA; aquí lo estrecho es
          un carril fijo. */}
      <div className="grid grid-cols-3 gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
        <FlowFigure label={t.flow_new} value={`+${newThisMonth}`} tone="var(--color-success)" />
        <FlowFigure
          label={t.flow_churned}
          value={`−${churnedThisMonth}`}
          tone="var(--color-danger)"
        />
        <FlowFigure label={t.flow_net} value={signed(net)} />
      </div>
      <dl className="flex flex-col divide-y divide-[color:var(--color-border-soft)] border-t border-[color:var(--color-border-soft)]">
        {[
          { label: t.stat_active_clients, value: String(data.activeClients) },
          { label: t.flow_trials, value: String(trialsOpen) },
          { label: t.stat_sessions_week, value: String(data.sessionsThisWeek) },
        ].map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 py-1.5">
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
    <div className="flex flex-col gap-0.5 rounded-[10px] bg-[color:var(--color-surface-inset)] px-2.5 py-2">
      <span
        className="font-[family-name:var(--font-display)] text-[20px] font-extrabold leading-none tabular-nums"
        style={{ color: tone ?? 'var(--color-text-strong)' }}
      >
        {value}
      </span>
      <span className="text-3xs leading-tight text-[color:var(--color-text-muted)]">{label}</span>
    </div>
  );
}

// ─── 3a. Próximos cobros: a quién, cuánto, cuándo y cómo ───────────────────

/**
 * La lista que la pantalla no podía enseñar antes de que existiera el modelo de
 * suscripciones. Es una TABLA, no un gráfico: nueve nombres con importe, fecha y método son
 * clases con significado, y a partir de siete la skill manda tabla —más colores sólo
 * emborronarían.
 */
function UpcomingCard({
  charges,
  currency,
  scheduledCents,
  t,
}: {
  charges: UpcomingCharge[];
  currency: string;
  scheduledCents: number;
  t: DashDict;
}) {
  const visible = charges.slice(0, VISIBLE_UPCOMING);
  const rest = charges.length - visible.length;

  return (
    <Card>
      <CardHead
        title={t.upcoming_title}
        hint={
          <span className="font-bold tabular-nums text-[color:var(--color-text-strong)]">
            {`${formatMoney(scheduledCents, currency)} ${t.upcoming_total}`}
          </span>
        }
      />
      {charges.length === 0 ? (
        <EmptyLine>{t.upcoming_empty}</EmptyLine>
      ) : (
        <ul className="flex flex-col divide-y divide-[color:var(--color-border-soft)]">
          {visible.map((charge) => (
            <li
              key={charge.subscriptionId}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-0.5 py-2 first:pt-0"
            >
              {/* Columna del día: la primera pregunta es «cuándo». */}
              <span className="flex w-[52px] shrink-0 flex-col items-start">
                <span className="text-[13px] font-extrabold leading-none tabular-nums text-[color:var(--color-text-strong)]">
                  {shortDate(charge.chargeOnUtc)}
                </span>
                <span className="text-3xs leading-tight text-[color:var(--color-label)]">
                  {whenLabel(charge.daysUntil, t)}
                </span>
              </span>

              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[13px] font-bold leading-tight text-[color:var(--color-text-strong)]">
                  {charge.clientName}
                </span>
                <span className="flex min-w-0 items-center gap-1 text-2xs leading-tight text-[color:var(--color-text-muted)]">
                  <MethodIcon
                    method={charge.method}
                    className="shrink-0 text-[color:var(--color-label)]"
                  />
                  <span className="truncate">
                    {`${methodLabel(charge.method, t)} · ${charge.serviceName}`}
                  </span>
                </span>
              </span>

              <span className="flex shrink-0 flex-col items-end">
                <span className="text-[13px] font-extrabold leading-none tabular-nums text-[color:var(--color-text-strong)]">
                  {formatMoney(charge.amountCents, currency)}
                </span>
                {/* Un cargo o entra solo, o va a fallar, o hay que ir a por él. Las tres
                    cosas se dicen con palabra —y las dos malas, además, con icono. */}
                {charge.willFail ? (
                  <span
                    className="flex items-center gap-1 text-3xs font-bold leading-tight"
                    style={{ color: 'var(--color-danger)' }}
                  >
                    <AlertTriangle size={10} aria-hidden />
                    {t.upcoming_will_fail}
                  </span>
                ) : charge.pastDue ? (
                  <span
                    className="flex items-center gap-1 text-3xs font-bold leading-tight"
                    style={{ color: 'var(--color-warn)' }}
                  >
                    <AlertTriangle size={10} aria-hidden />
                    {t.upcoming_past_due}
                  </span>
                ) : (
                  <span className="text-3xs leading-tight text-[color:var(--color-label)]">
                    {charge.automatic ? t.upcoming_automatic : t.upcoming_manual}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <CardLink href={ROUTES.app.business.clients()} eventId="business.dashboard.clients.open">
        {rest > 0 ? `${t.upcoming_more} ${rest}` : t.go_clients}
      </CardLink>
    </Card>
  );
}

// ─── 3b. Cobros vencidos (accionable) ──────────────────────────────────────

function OverdueCard({
  payments,
  overdueCents,
  currency,
  t,
  remindingPaymentId,
  remindedPaymentIds,
  remindError,
  onRemindPayment,
}: {
  payments: OverduePayment[];
  overdueCents: number;
  currency: string;
  t: DashDict;
} & Pick<
  DashboardViewProps,
  'remindingPaymentId' | 'remindedPaymentIds' | 'remindError' | 'onRemindPayment'
>) {
  return (
    <Card>
      <CardHead
        title={t.overdue_title}
        hint={
          payments.length > 0 ? (
            <strong
              className="font-bold tabular-nums"
              style={{ color: 'var(--color-danger)' }}
            >{`${formatMoney(overdueCents, currency)} ${t.overdue_total}`}</strong>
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
              <li key={payment.id} className="flex items-center gap-2 py-2.5 first:pt-0">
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
                    <span className="truncate">{`· ${payment.invoiceRef}`}</span>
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
        {t.go_billing}
      </CardLink>
    </Card>
  );
}

// ─── 3c. Medios de pago rotos ──────────────────────────────────────────────

/**
 * Distinto de un cobro vencido, y por eso va en su propia tarjeta: la factura vencida es
 * dinero que el cliente no ha pagado —se reclama—; esto es el canal de cobro roto por el que
 * ni siquiera se va a intentar cobrar —se arregla—. Meterlos en la misma lista haría que el
 * botón «Reclamar» apareciera junto a una tarjeta caducada, que no se reclama a nadie.
 */
function IssuesCard({
  issues,
  currency,
  now,
  t,
}: {
  issues: PaymentIssue[];
  currency: string;
  now: Date;
  t: DashDict;
}) {
  return (
    <Card>
      <CardHead title={t.issues_title} hint={t.issues_hint} />
      {issues.length === 0 ? (
        <EmptyLine>{t.issues_empty}</EmptyLine>
      ) : (
        <ul className="flex flex-col divide-y divide-[color:var(--color-border-soft)]">
          {issues.map((issue) => {
            const tone = issueTone(issue.kind);
            const future = new Date(issue.atUtc).getTime() > now.getTime();
            return (
              <li key={issue.id} className="flex items-center gap-2.5 py-2.5 first:pt-0">
                <span
                  aria-hidden
                  className="flex size-7 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background: 'var(--color-surface-inset)',
                    color: tone,
                  }}
                >
                  <AlertTriangle size={14} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[13px] font-bold leading-tight text-[color:var(--color-text-strong)]">
                    {issue.clientName}
                  </span>
                  <span className="truncate text-2xs leading-tight" style={{ color: tone }}>
                    {issueLabel(issue.kind, t)}
                  </span>
                  {issue.detail !== null && (
                    <span className="truncate text-3xs leading-tight text-[color:var(--color-label)]">
                      {issue.detail}
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end">
                  <span className="text-[13px] font-extrabold tabular-nums text-[color:var(--color-text-strong)]">
                    {formatMoney(issue.amountCents, currency)}
                  </span>
                  <span className="text-2xs tabular-nums text-[color:var(--color-label)]">
                    {`${future ? t.issue_until : t.issue_since} ${shortDate(issue.atUtc)}`}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <CardLink href={ROUTES.app.business.clients()} eventId="business.dashboard.clients.open">
        {t.go_clients}
      </CardLink>
    </Card>
  );
}

// ─── 4. Registro de actividad ──────────────────────────────────────────────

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
        // A lo ancho y en columnas: siete eventos en una lista vertical dejaban medio folio
        // en blanco, que era el defecto original de esta pantalla.
        <ol className="grid gap-x-6 gap-y-0 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-2.5 border-b border-[color:var(--color-border-soft)] py-2 last:border-b-0"
            >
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
    <p className="rounded-[10px] border border-dashed border-[color:var(--color-border)] px-3 py-5 text-center text-xs text-[color:var(--color-text-muted)]">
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
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_352px]">
        <div className="h-[400px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
        <div className="h-[400px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
      </div>
      <div className="grid gap-3 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-[260px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]"
          />
        ))}
      </div>
    </div>
  );
}
