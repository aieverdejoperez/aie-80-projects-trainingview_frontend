'use client';

// figma-frame: /business/reports
// reports-view.tsx — visual PURO de INFORMES. Recibe ReportsViewProps; NO importa runtime
// de api/ (B8, sólo type-only del contrato).
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ CONTESTA LA PANTALLA
// ─────────────────────────────────────────────────────────────────────────────
//
// La versión anterior pintaba tres series —ingresos, clientes, ranking— y no contestaba
// ninguna pregunta de gestión. Además salía de un fixture propio, así que sus cifras no
// tenían por qué cuadrar con las del Resumen. Ahora todo se deriva de suscripciones,
// facturas y clientes (ver la cabecera del handler), y la pantalla se ordena por las cinco
// preguntas que un autónomo trae cuando abre un informe:
//
//   1. ¿CÓMO VA EL INGRESO? — doce meses, con el mes en curso marcado como lo que es (una
//      previsión) y el listón de la media al lado.
//   2. ¿QUÉ VA A PASAR? — la previsión, que NO es una recta ajustada a la curva sino el
//      recurrente ya contratado, con lo que puede tumbarla declarado debajo.
//   3. ¿CUÁNTO DE LO QUE FACTURO ENTRA? — emitir no es cobrar, y la diferencia es dinero
//      que está fuera.
//   4. ¿QUIÉN SE VA? — altas y bajas mes a mes, y qué porcentaje de la cartera aguanta.
//   5. ¿QUÉ SERVICIO COMPENSA? — el ranking, medido en MRR normalizado a mes, que es lo
//      único que permite comparar un mensual de 90 € con un anual de 960 €.
//
// ─────────────────────────────────────────────────────────────────────────────
// LOS GRÁFICOS (decisiones tomadas con la skill `dataviz` delante, y una de ellas
// cambió el diseño)
// ─────────────────────────────────────────────────────────────────────────────
//
// · UNA SOLA TINTA DE DATO en toda la pantalla: `--color-olive` (#556500, 6,47:1 sobre
//   blanco, comprobado con el validador de la skill). Es la misma que usa el Resumen, así
//   que las dos pantallas hablan igual. El lima NO aparece como relleno: es marca y acción.
//
// · ALTAS Y BAJAS NO SE DISTINGUEN POR COLOR, SE DISTINGUEN POR LADO. Esta es la decisión
//   que cambió el diseño. Lo natural era pintar las altas en verde y las bajas en rojo —es
//   lo que hace media industria—, así que se pasó el par por el validador antes de
//   escribirlo: verde y rojo dan ΔE 1,7 bajo deuteranopía, o sea INDISTINGUIBLES. Probado
//   el par de marca (oliva contra rojo), tampoco: ΔE 4,6 bajo protanopía, por debajo del
//   suelo de 6. Conclusión: en esta paleta NO existe un par de tintas que aguante un
//   gráfico de dos series, y forzarlo habría dejado el gráfico ilegible para una parte de
//   los usuarios sin que nadie se enterara. Así que la polaridad la lleva la POSICIÓN
//   —altas arriba de la línea, bajas debajo— con la misma tinta en los dos brazos y cada
//   brazo rotulado. La posición no depende de la visión del color.
//
// · EL ROJO SÓLO PARA LO QUE ESTÁ MAL: lo vencido y el ingreso en riesgo. Nunca para
//   identificar una serie, y siempre con icono o palabra al lado.
//
// · REJILLA de filetes SÓLIDOS de 1 px. El ÚNICO trazo discontinuo de la pantalla es la
//   media del periodo, que sí es un listón contra el que se juzga cada mes — que es
//   exactamente lo que la línea discontinua debe significar.
//
// · ETIQUETAS DIRECTAS CON CUENTAGOTAS (el mes en curso y la previsión, que son los puntos
//   que cuentan la historia) y no un número encima de cada barra, que es ruido. Lo demás lo
//   llevan el eje, el hover y la tabla gemela en `sr-only`: ningún valor queda encerrado en
//   un color ni en un hover.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Text } from '@/shared/ui';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';
import type {
  BusinessReports,
  ReportsCollection,
  ReportsForecast,
  ReportsRetentionPoint,
  ReportsRevenuePoint,
  ReportsService,
} from '../api/contracts/business-reports.contract';
import type { ReportsViewProps } from './reports-view-props';

type ReportsDict = BusinessDict['reports'];

/** La única tinta de DATO de la pantalla. Todo lo demás es tinta de texto o de estado. */
const INK = 'var(--color-olive)';
/** Lavado de la misma tinta para lo que aún no ha ocurrido (mes abierto y previsión). */
const INK_WASH = 'color-mix(in oklch, var(--color-olive) 26%, var(--color-surface))';

/** Alto del área de trazado, en px. Fijo: los % dentro de flex no resuelven. */
const PLOT_HEIGHT = 170;
/** Ancho de la columna del eje Y, reservado también bajo los meses para que todo alinee. */
const AXIS_WIDTH = 56;
/** Grosor máximo de columna: el aire es del dato, nunca se llena el hueco. */
const BAR_MAX_WIDTH = 26;
/** Alto de cada brazo del gráfico de altas/bajas. */
const FLOW_ARM_HEIGHT = 46;

// ─── Formato ───────────────────────────────────────────────────────────────

function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
}

function monthLabel(month: string): string {
  const [year, mm] = month.split('-');
  return new Date(Number(year), Number(mm) - 1, 1).toLocaleDateString('es-ES', { month: 'short' });
}

/**
 * Fecha del mes SIGUIENTE al dado. `new Date(year, mm, 1)` con `mm` sin restarle 1 ya
 * apunta al mes de después, y JavaScript hace el salto de año solo (diciembre → enero).
 */
function nextMonthDate(month: string): Date {
  const parts = month.split('-');
  return new Date(Number(parts[0] ?? 0), Number(parts[1] ?? 1), 1);
}

/** Etiqueta corta del mes siguiente, para la columna de previsión. */
function nextMonthLabel(month: string): string {
  return nextMonthDate(month).toLocaleDateString('es-ES', { month: 'short' });
}

/** Nombre largo del mes siguiente, para el rótulo de la previsión («septiembre»). */
function nextMonthName(month: string): string {
  return nextMonthDate(month).toLocaleDateString('es-ES', { month: 'long' });
}

/**
 * Porcentaje con signo explícito («+12 %», «−4 %», «0 %»): una variación se lee por su
 * signo antes que por su cifra. Escrito con `if` y no con ternarios encadenados a
 * propósito: la forma compacta mete un `>` y un `<` en la misma línea y el guard
 * `view-authoring` la confunde con texto suelto dentro del JSX.
 */
function signedPct(value: number): string {
  const magnitude = `${Math.abs(value)} %`;
  if (value > 0) return `+${magnitude}`;
  if (value < 0) return `−${magnitude}`;
  return magnitude;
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

// ─── Pantalla ──────────────────────────────────────────────────────────────

export function ReportsView({ data, loading, error }: ReportsViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).reports;

  return (
    <div
      data-page-id="PAGE-R034-business-reports"
      data-figma-frame="R034"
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
        {data && (
          <span className="text-2xs text-[color:var(--color-label)]">
            {`${t.period} ${data.revenue.length} ${t.months}`}
          </span>
        )}
      </header>

      {loading ? (
        <ReportsSkeleton />
      ) : error ? (
        <Notice>{t.error}</Notice>
      ) : !data ? (
        <Notice>{t.empty}</Notice>
      ) : (
        <>
          <KpiStrip data={data} t={t} />

          {/* Fila 1 — la curva del ingreso y lo que viene. Las dos tarjetas se estiran a la
              misma altura (defecto de grid) para que la banda sea un rectángulo y no una
              escalera: el aire sobrante queda DENTRO del borde, que se lee como intencionado,
              en vez de como un hueco entre tarjetas. */}
          <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
            <RevenueCard data={data} t={t} />
            <ForecastCard
              forecast={data.forecast}
              currency={data.currency}
              month={data.month}
              t={t}
            />
          </div>

          {/* Fila 2 — el dinero que está fuera y la gente que se va. Sin `items-start`: en
              grid el estiramiento es el defecto, y es lo que deja el borde inferior de la
              banda recto en vez de dentado cuando una tarjeta tiene una fila más. */}
          <div className="grid gap-3 xl:grid-cols-2">
            <CollectionCard collection={data.collection} currency={data.currency} t={t} />
            <ChurnCard revenue={data.revenue} retention={data.retention} t={t} />
          </div>

          {/* Fila 3 — qué compensa, a lo ancho y denso. */}
          <ServicesCard services={data.services} currency={data.currency} t={t} />
        </>
      )}
    </div>
  );
}

// ─── Piezas compartidas ────────────────────────────────────────────────────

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

function CardHead({ title, hint }: { title: string; hint?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 className="text-[13px] font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
        {title}
      </h3>
      {hint ? <span className="text-2xs text-[color:var(--color-label)]">{hint}</span> : null}
    </div>
  );
}

function DataLabel({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
      {children}
    </span>
  );
}

// ─── Cinta de cifras ───────────────────────────────────────────────────────

/**
 * Las cinco cifras con las que se abre un informe. Son stat tiles y no un gráfico: un
 * número suelto no es una serie, y una barra sola nunca es la forma correcta de enseñarlo.
 *
 * Salen de los mismos agregados que los gráficos de abajo, así que la cinta no puede
 * contradecirlos. Y el RECURRENTE es, a propósito, la misma cifra que enseña el Resumen:
 * es el número por el que se comprueba que las dos pantallas dicen la verdad.
 */
function KpiStrip({ data, t }: { data: BusinessReports; t: ReportsDict }) {
  const down = data.deltaPct !== null && data.deltaPct < 0;

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-border)] md:grid-cols-3 xl:grid-cols-5">
      <Kpi
        label={t.kpi_total}
        value={formatMoney(data.totalCents, data.currency)}
        hint={`${data.revenue.length} ${t.kpi_months}`}
      />
      <Kpi
        label={t.kpi_average}
        value={formatMoney(data.averageCents, data.currency)}
        hint={t.kpi_average_hint}
      />
      <Kpi
        label={t.kpi_delta}
        value={data.deltaPct === null ? '—' : signedPct(data.deltaPct)}
        hint={t.kpi_delta_hint}
        // El tono sólo aparece si el dato ES un estado: una caída. Subir es lo normal.
        tone={down ? 'var(--color-danger)' : undefined}
        icon={
          data.deltaPct === null ? undefined : down ? (
            <TrendingDown size={13} aria-hidden />
          ) : (
            <TrendingUp size={13} aria-hidden />
          )
        }
      />
      <Kpi
        label={t.kpi_mrr}
        value={formatMoney(data.forecast.mrrCents, data.currency)}
        hint={t.kpi_mrr_hint}
        tone={INK}
      />
      <Kpi
        label={t.kpi_collected}
        value={`${data.collection.collectedPct} %`}
        hint={t.kpi_collected_hint}
        tone={INK}
      />
    </dl>
  );
}

function Kpi({
  label,
  value,
  hint,
  tone,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5 bg-[color:var(--color-surface)] px-4 py-3">
      <dt className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
        {label}
      </dt>
      {/* Figuras proporcionales (sin tabular-nums): a este tamaño las de ancho fijo se
          ven sueltas. `tabular-nums` se reserva para columnas que alinean. */}
      <dd
        className="flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[22px] font-extrabold leading-none"
        style={{ color: tone ?? 'var(--color-text-strong)' }}
      >
        {icon}
        {value}
      </dd>
      {hint && <span className="text-2xs text-[color:var(--color-text-muted)]">{hint}</span>}
    </div>
  );
}

// ─── 1. Cómo evoluciona el ingreso ─────────────────────────────────────────

function RevenueCard({ data, t }: { data: BusinessReports; t: ReportsDict }) {
  return (
    <Card>
      <CardHead title={t.revenue_title} hint={t.revenue_hint} />
      <RevenueChart
        points={data.revenue}
        forecastCents={data.forecast.nextMonthCents}
        averageCents={data.averageCents}
        currency={data.currency}
        month={data.month}
        t={t}
      />
    </Card>
  );
}

/**
 * Doce meses de facturación + la columna de previsión.
 *
 * Las alturas van en PÍXELES sobre una caja de alto fijo: con porcentajes dentro de un flex
 * sin altura definida las barras no se pintan (fue el bug original de esta pantalla — el
 * gráfico salía en blanco con los meses del eje y ni una barra).
 */
function RevenueChart({
  points,
  forecastCents,
  averageCents,
  currency,
  month,
  t,
}: {
  points: ReportsRevenuePoint[];
  forecastCents: number;
  averageCents: number;
  currency: string;
  month: string;
  t: ReportsDict;
}) {
  const top = niceCeil(Math.max(...points.map((p) => p.amountCents), forecastCents));
  const averagePct = Math.min(94, (averageCents / top) * 100);

  /** La previsión se pinta como una columna más, al final y en lavado: es el mes que viene. */
  const columns = [
    ...points.map((point) => ({
      key: point.month,
      label: monthLabel(point.month),
      amountCents: point.amountCents,
      open: point.partial,
      forecast: false,
    })),
    {
      key: 'forecast',
      label: nextMonthLabel(month),
      amountCents: forecastCents,
      open: true,
      forecast: true,
    },
  ];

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
          {/* Rejilla: filetes SÓLIDOS de 1 px, un paso por encima del fondo. */}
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
          <span
            className="absolute left-0 z-10 rounded-[4px] bg-[color:var(--color-surface)] pr-1 text-2xs font-semibold text-[color:var(--color-text-faint)]"
            style={{ bottom: `calc(${averagePct}% + 2px)` }}
          >
            {`${t.chart_average} ${formatMoney(averageCents, currency)}`}
          </span>

          {/* `gap-1.5` = 6 px de superficie entre columnas: la separación la hace el hueco,
              nunca un borde alrededor de la marca. */}
          <div className="absolute inset-0 flex items-end gap-1.5">
            {columns.map((column) => {
              const height = Math.max(2, Math.round((column.amountCents / top) * PLOT_HEIGHT));
              return (
                <div key={column.key} className="group relative flex min-w-0 flex-1 justify-center">
                  {/* Etiqueta directa SÓLO sobre lo que aún no ha ocurrido: el mes abierto y
                      la previsión. Un número encima de cada barra sería ruido. */}
                  {column.open && (
                    <span
                      className="absolute z-10 -translate-y-full whitespace-nowrap text-2xs font-bold tabular-nums"
                      style={{ bottom: height + 4, color: INK }}
                    >
                      {formatMoney(column.amountCents, currency)}
                    </span>
                  )}
                  <span
                    className={cn('w-full rounded-t-[4px]', column.open && 'border-t-2')}
                    style={{
                      height,
                      maxWidth: BAR_MAX_WIDTH,
                      background: column.open ? INK_WASH : INK,
                      borderTopColor: column.open ? INK : undefined,
                    }}
                  />
                  {/* Capa de hover: no sustituye a nada —el eje y la tabla gemela ya llevan
                      los valores—, sólo evita estimar a ojo contra la rejilla. */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-[color:var(--color-text-strong)] px-2 py-1 text-2xs font-semibold tabular-nums text-[color:var(--color-surface)] group-hover:block"
                  >
                    {`${column.label} · ${formatMoney(column.amountCents, currency)}${
                      column.forecast
                        ? ` · ${t.chart_forecast}`
                        : column.open
                          ? ` · ${t.chart_open_month}`
                          : ''
                    }`}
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
          {columns.map((column) => (
            <span
              key={column.key}
              className={cn(
                'min-w-0 flex-1 truncate text-center text-2xs font-semibold uppercase',
                column.open
                  ? 'text-[color:var(--color-text-strong)]'
                  : 'text-[color:var(--color-label)]',
              )}
            >
              {column.label}
            </span>
          ))}
        </div>
      </div>

      {/* Leyenda mínima: con una sola serie el título ya dice qué se pinta; lo único que hay
          que declarar es qué significa la columna en lavado. */}
      <figcaption className="flex flex-wrap gap-3 text-2xs text-[color:var(--color-label)]">
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-2.5 w-2 rounded-[2px] border-t-2"
            style={{ background: INK_WASH, borderTopColor: INK }}
          />
          {t.chart_legend_open}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-0 w-4 border-t border-dashed border-[color:var(--color-text-faint)]"
          />
          {t.chart_legend_average}
        </span>
      </figcaption>

      {/* Gemela en tabla: todo valor es alcanzable sin depender del color ni del hover. */}
      <table className="sr-only">
        <caption>{t.revenue_title}</caption>
        <thead>
          <tr>
            <th scope="col">{t.col_month}</th>
            <th scope="col">{t.col_amount}</th>
          </tr>
        </thead>
        <tbody>
          {columns.map((column) => (
            <tr key={column.key}>
              <th scope="row">
                {`${column.label}${column.forecast ? ` (${t.chart_forecast})` : column.open ? ` (${t.chart_open_month})` : ''}`}
              </th>
              <td>{formatMoney(column.amountCents, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

// ─── 2. Previsión ──────────────────────────────────────────────────────────

/**
 * La previsión NO es un gráfico: es un número con su explicación. Meterlo en una barra sola
 * habría sido la forma equivocada —una barra suelta no compara con nada— y la skill lo dice
 * sin rodeos: un valor único es una stat tile, no un chart.
 */
function ForecastCard({
  forecast,
  currency,
  month,
  t,
}: {
  forecast: ReportsForecast;
  currency: string;
  month: string;
  t: ReportsDict;
}) {
  const riskPct =
    forecast.mrrCents > 0 ? Math.round((forecast.atRiskCents / forecast.mrrCents) * 100) : 0;

  return (
    <Card className="gap-4">
      <div className="flex flex-col gap-1">
        <DataLabel>{`${t.forecast_title} ${nextMonthName(month)}`}</DataLabel>
        <span className="font-[family-name:var(--font-display)] text-[34px] font-extrabold leading-none tracking-tight text-[color:var(--color-text-strong)]">
          {formatMoney(forecast.nextMonthCents, currency)}
        </span>
        <Text size="xs" tone="muted">
          {t.forecast_hint}
        </Text>
      </div>

      {/* Lo que puede tumbar la previsión. Rojo porque ESTÁ mal, con icono y palabra. */}
      <div className="flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
        <CardHead title={t.forecast_risk_title} />
        {forecast.atRiskSubscriptions === 0 ? (
          <EmptyLine>{t.forecast_risk_empty}</EmptyLine>
        ) : (
          <>
            <div className="flex items-baseline gap-2">
              <span
                className="flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[22px] font-extrabold leading-none"
                style={{ color: 'var(--color-danger)' }}
              >
                <AlertTriangle size={15} aria-hidden />
                {formatMoney(forecast.atRiskCents, currency)}
              </span>
              <span className="text-2xs text-[color:var(--color-label)]">
                {`${riskPct} % ${t.forecast_risk_of_mrr}`}
              </span>
            </div>
            <Text size="xs" tone="muted">
              {`${forecast.atRiskSubscriptions} ${t.forecast_risk_subs}`}
            </Text>
            {/* Medidor de riesgo: la pista es la misma magnitud en claro, y el relleno es
                la parte comprometida. Sin la cifra al lado un medidor casi vacío parece un
                fallo de pintado. */}
            <div
              className="relative h-2 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
              role="meter"
              aria-valuenow={riskPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t.forecast_risk_title}
            >
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ width: `${Math.max(2, riskPct)}%`, background: 'var(--color-danger)' }}
              />
            </div>
          </>
        )}
      </div>
    </Card>
  );
}

// ─── 3. Facturado frente a cobrado ─────────────────────────────────────────

/**
 * Un ratio contra un límite es un MEDIDOR, no un gráfico de tarta de dos porciones. La
 * pista y el relleno son la misma magnitud, así que van en la misma tinta: el hueco no es
 * «otra categoría», es la parte que falta.
 *
 * Debajo, el desglose en tabla. A partir de cuatro clases con significado la skill manda
 * tabla: cuatro colores más no aclararían nada que la cifra no diga mejor.
 */
function CollectionCard({
  collection,
  currency,
  t,
}: {
  collection: ReportsCollection;
  currency: string;
  t: ReportsDict;
}) {
  const rows: { label: string; value: number; tone?: string; hint?: string }[] = [
    { label: t.collection_collected, value: collection.collectedCents, tone: INK },
    { label: t.collection_outstanding, value: collection.outstandingCents },
    {
      label: t.collection_overdue,
      value: collection.overdueCents,
      tone: collection.overdueCents > 0 ? 'var(--color-danger)' : undefined,
      hint: `${collection.overdueInvoices} ${t.collection_invoices}`,
    },
    // La rectificada se declara aparte y NO como deuda: está anulada, no impagada.
    {
      label: t.collection_rectified,
      value: collection.rectifiedCents,
      hint: t.collection_rectified_hint,
    },
  ];

  return (
    <Card>
      <CardHead
        title={t.collection_title}
        hint={`${formatMoney(collection.invoicedCents, currency)} ${t.collection_invoiced}`}
      />

      <div className="flex flex-col gap-1.5">
        <div
          className="relative h-3 w-full overflow-hidden rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-primary-soft)]"
          role="meter"
          aria-valuenow={collection.collectedPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t.collection_meter_label}
        >
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 rounded-full"
            style={{
              width: `${Math.max(collection.collectedCents > 0 ? 2 : 0, collection.collectedPct)}%`,
              background: INK,
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs">
          <span className="font-bold tabular-nums" style={{ color: INK }}>
            {`${collection.collectedPct} % ${t.collection_meter_collected}`}
          </span>
          <span className="text-[color:var(--color-label)]">{t.collection_meter_hint}</span>
        </div>
      </div>

      <dl className="flex flex-col divide-y divide-[color:var(--color-border-soft)] border-t border-[color:var(--color-border-soft)]">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 py-2">
            <dt className="flex items-baseline gap-2 text-xs text-[color:var(--color-text-muted)]">
              {row.label}
              {row.hint && (
                <span className="text-2xs text-[color:var(--color-label)]">{row.hint}</span>
              )}
            </dt>
            <dd
              className="text-right text-[13px] font-extrabold tabular-nums"
              style={{ color: row.tone ?? 'var(--color-text-strong)' }}
            >
              {formatMoney(row.value, currency)}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

// ─── 4. Quién se va ────────────────────────────────────────────────────────

/**
 * Altas y bajas mes a mes. LA POLARIDAD LA LLEVA LA POSICIÓN, no el color (ver la cabecera
 * del archivo: en esta paleta ningún par de tintas supera el suelo de separación CVD, así
 * que un gráfico de dos series por color sería ilegible para parte de los usuarios sin que
 * nadie se enterara). Arriba de la línea, altas; debajo, bajas; misma tinta, cada brazo con
 * su rótulo permanente a la izquierda.
 */
function ChurnCard({
  revenue,
  retention,
  t,
}: {
  revenue: ReportsRevenuePoint[];
  retention: ReportsRetentionPoint[];
  t: ReportsDict;
}) {
  const maxFlow = Math.max(
    1,
    ...revenue.map((point) => Math.max(point.newClients, point.churnedClients)),
  );
  const totalNew = revenue.reduce((acc, point) => acc + point.newClients, 0);
  const totalChurned = revenue.reduce((acc, point) => acc + point.churnedClients, 0);
  const closedRetention = retention.filter((point) => point.startedWith > 0);
  const avgRetention =
    closedRetention.length > 0
      ? Math.round(
          closedRetention.reduce((acc, point) => acc + point.retentionPct, 0) /
            closedRetention.length,
        )
      : 100;

  return (
    <Card>
      <CardHead
        title={t.churn_title}
        hint={
          <span>
            <strong className="font-bold tabular-nums text-[color:var(--color-text-strong)]">
              {`${avgRetention} %`}
            </strong>{' '}
            {t.churn_avg_retention}
          </span>
        }
      />

      <figure className="m-0 flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="w-[42px] shrink-0 text-right font-mono text-3xs font-semibold uppercase tracking-[0.06em] text-[color:var(--color-label)]">
            {t.churn_new}
          </span>
          <div className="flex min-w-0 flex-1 items-end gap-1" style={{ height: FLOW_ARM_HEIGHT }}>
            {revenue.map((point) => (
              <FlowBar
                key={point.month}
                value={point.newClients}
                max={maxFlow}
                direction="up"
                label={`${monthLabel(point.month)} · ${point.newClients} ${t.churn_new}`}
              />
            ))}
          </div>
        </div>

        {/* La línea base. Es lo que convierte dos filas de barras en un solo gráfico. */}
        <div className="flex items-center gap-2">
          <span className="w-[42px] shrink-0" />
          <span
            className="min-w-0 flex-1 border-t border-[color:var(--color-border)]"
            aria-hidden
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="w-[42px] shrink-0 text-right font-mono text-3xs font-semibold uppercase tracking-[0.06em] text-[color:var(--color-label)]">
            {t.churn_lost}
          </span>
          <div
            className="flex min-w-0 flex-1 items-start gap-1"
            style={{ height: FLOW_ARM_HEIGHT }}
          >
            {revenue.map((point) => (
              <FlowBar
                key={point.month}
                value={point.churnedClients}
                max={maxFlow}
                direction="down"
                label={`${monthLabel(point.month)} · ${point.churnedClients} ${t.churn_lost}`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-[42px] shrink-0" />
          <div className="flex min-w-0 flex-1 gap-1">
            {revenue.map((point) => (
              <span
                key={point.month}
                className="min-w-0 flex-1 truncate text-center text-3xs font-semibold uppercase text-[color:var(--color-label)]"
              >
                {monthLabel(point.month)}
              </span>
            ))}
          </div>
        </div>

        <figcaption className="pt-1 text-2xs text-[color:var(--color-label)]">
          {`${totalNew} ${t.churn_total_new} · ${totalChurned} ${t.churn_total_lost} · ${t.churn_net} ${totalNew - totalChurned > 0 ? '+' : ''}${totalNew - totalChurned}`}
        </figcaption>

        <table className="sr-only">
          <caption>{t.churn_title}</caption>
          <thead>
            <tr>
              <th scope="col">{t.col_month}</th>
              <th scope="col">{t.churn_new}</th>
              <th scope="col">{t.churn_lost}</th>
              <th scope="col">{t.churn_retention}</th>
            </tr>
          </thead>
          <tbody>
            {revenue.map((point, index) => (
              <tr key={point.month}>
                <th scope="row">{monthLabel(point.month)}</th>
                <td>{point.newClients}</td>
                <td>{point.churnedClients}</td>
                <td>{`${retention[index]?.retentionPct ?? 100} %`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
    </Card>
  );
}

/**
 * Una columna de un brazo. `direction` decide de qué lado de la línea crece: es el canal
 * que sustituye al color, y funciona igual con o sin visión cromática.
 */
function FlowBar({
  value,
  max,
  direction,
  label,
}: {
  value: number;
  max: number;
  direction: 'up' | 'down';
  label: string;
}) {
  const height = value === 0 ? 0 : Math.max(3, Math.round((value / max) * FLOW_ARM_HEIGHT));

  return (
    <div className="group relative flex min-w-0 flex-1 justify-center">
      <span
        className={cn(
          'w-full',
          direction === 'up' ? 'rounded-t-[4px]' : 'rounded-b-[4px]',
          // El brazo de las bajas va en lavado: misma tinta, un paso más claro, para que la
          // mitad de arriba (lo que crece) pese más a la vista sin recurrir a otro color.
        )}
        style={{
          height,
          maxWidth: 20,
          background: direction === 'up' ? INK : INK_WASH,
          borderBottom: direction === 'down' ? `2px solid ${INK}` : undefined,
        }}
      />
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute left-1/2 z-20 hidden -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-[color:var(--color-text-strong)] px-2 py-1 text-2xs font-semibold tabular-nums text-[color:var(--color-surface)] group-hover:block',
          direction === 'up' ? 'bottom-full mb-1' : 'top-full mt-1',
        )}
      >
        {label}
      </span>
    </div>
  );
}

// ─── 5. Qué servicio compensa ──────────────────────────────────────────────

/**
 * Ranking por MRR. UNA sola tinta para todas las barras: los servicios son categorías
 * NOMINALES, así que teñir cada barra de un color distinto —o de un tono según su valor—
 * gastaría el canal de identidad en repetir lo que la longitud de la barra ya dice. El
 * único énfasis es el primero, que va a tinta plena.
 */
function ServicesCard({
  services,
  currency,
  t,
}: {
  services: ReportsService[];
  currency: string;
  t: ReportsDict;
}) {
  const max = Math.max(1, ...services.map((service) => service.mrrCents));

  return (
    <Card>
      <CardHead title={t.services_title} hint={t.services_hint} />

      {services.length === 0 ? (
        <EmptyLine>{t.empty_series}</EmptyLine>
      ) : (
        <div className="flex flex-col">
          <div className="grid grid-cols-[minmax(0,1fr)_64px_88px_96px_56px] gap-3 border-b border-[color:var(--color-border)] pb-1.5 font-mono text-3xs font-bold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
            <span>{t.col_service}</span>
            <span className="text-right">{t.col_clients}</span>
            <span className="text-right">{t.col_ticket}</span>
            <span className="text-right">{t.col_mrr}</span>
            <span className="text-right">{t.col_share}</span>
          </div>

          <ul className="flex flex-col">
            {services.map((service, index) => (
              <li
                key={service.serviceId}
                className="grid grid-cols-[minmax(0,1fr)_64px_88px_96px_56px] items-center gap-3 border-b border-[color:var(--color-border-soft)] py-2 last:border-b-0"
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="truncate text-[13px] font-bold text-[color:var(--color-text-strong)]">
                      {service.name}
                    </span>
                    {/* Un servicio archivado que sigue cobrando tiene que verse: explica un
                        ingreso que ya no crecerá. */}
                    {service.archived && (
                      <span className="shrink-0 rounded-full border border-[color:var(--color-border)] px-1.5 py-0.5 text-3xs font-semibold text-[color:var(--color-text-muted)]">
                        {t.services_archived}
                      </span>
                    )}
                  </span>
                  <span
                    aria-hidden
                    className="h-1.5 rounded-full"
                    style={{
                      width: `${Math.max(3, Math.round((service.mrrCents / max) * 100))}%`,
                      background: index === 0 ? INK : INK_WASH,
                      borderBottom: index === 0 ? undefined : `1px solid ${INK}`,
                    }}
                  />
                </span>
                <span className="text-right text-xs tabular-nums text-[color:var(--color-text-muted)]">
                  {service.liveSubscriptions}
                </span>
                <span className="text-right text-xs tabular-nums text-[color:var(--color-text-muted)]">
                  {formatMoney(service.avgTicketCents, currency)}
                </span>
                <span className="text-right text-[13px] font-extrabold tabular-nums text-[color:var(--color-text-strong)]">
                  {formatMoney(service.mrrCents, currency)}
                </span>
                <span className="text-right text-xs font-semibold tabular-nums text-[color:var(--color-text-muted)]">
                  {`${service.sharePct} %`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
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

function ReportsSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-[74px] animate-pulse rounded-[14px] bg-[color:var(--color-surface-inset)]" />
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="h-[290px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
        <div className="h-[290px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="h-[240px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]"
          />
        ))}
      </div>
      <div className="h-[220px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
    </div>
  );
}
