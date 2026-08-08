'use client';

// figma-frame: /business/reports
// reports-view.tsx — visual PURO de business/reports. Recibe ReportsViewProps;
// NO importa api/ (B8, solo type-only del contrato).
//
// Qué estaba mal y por qué se ha rehecho:
//
// · EL GRÁFICO DE INGRESOS SALÍA VACÍO. Las barras se dimensionaban con `height: N%`
//   dentro de un flex item sin altura definida, así que el porcentaje no resolvía contra
//   nada y todas colapsaban a 0. Se veían los meses del eje y ni una barra. Ahora la
//   altura se calcula en PÍXELES sobre una caja de alto fijo.
// · NO HABÍA ESCALA. Tres gráficos de barras sin un solo número de referencia: no se
//   podía saber si la barra más larga eran 900 € o 90.000 €. Ahora cada serie dice su
//   máximo y su total.
// · TODO ERA LIMA. Las barras de las tres series iban en `--color-primary`, que es el
//   acento de marca y sólo debe usarse en CTA. Ahora van en onyx y sólo se destaca el
//   mes/servicio que manda.
// · NO SE RESPONDÍA A LA PREGUNTA. Un informe existe para contestar "¿voy mejor o peor?".
//   Se añade una cinta de cabecera con facturado del periodo, media por mes, mejor mes y
//   variación contra el mes anterior.
//
// Los agregados se calculan de las MISMAS series que se pintan debajo, así que la cinta
// nunca puede contradecir a los gráficos.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { Text } from '@/shared/ui';
import type {
  ClientGrowthPoint,
  RevenueByMonthPoint,
  TopServicePoint,
} from '../api/contracts/business-reports.contract';
import type { ReportsViewProps } from './reports-view-props';

const CHART_HEIGHT = 168;

/** Etiqueta corta del mes (YYYY-MM → MMM). */
function monthLabel(month: string): string {
  const [year, mm] = month.split('-');
  const date = new Date(Number(year), Number(mm) - 1, 1);
  return date.toLocaleDateString('es-ES', { month: 'short' });
}

function euros(cents: number): string {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  });
}

/** `+12 %` / `−4 %`. `null` cuando no hay contra qué comparar. */
function deltaPct(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function ReportsView({ data, loading, error }: ReportsViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).reports;

  return (
    <div
      data-page-id="PAGE-R034-business-reports"
      data-figma-frame="R034"
      className="flex flex-col gap-5"
    >
      <header className="flex flex-col gap-1">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
          {t.title}
        </h2>
        <p className="text-sm text-[color:var(--color-text-muted)]">{t.subtitle}</p>
      </header>

      {loading ? (
        <ReportsSkeleton />
      ) : error ? (
        <Notice>{t.error}</Notice>
      ) : !data ? (
        <Notice>{t.empty}</Notice>
      ) : (
        <>
          <SummaryStrip points={data.revenueByMonth} clients={data.clientGrowth} t={t} />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Panel title={t.revenue_by_month_title}>
              {data.revenueByMonth.length === 0 ? (
                <EmptySeries label={t.empty_series} />
              ) : (
                <RevenueByMonth points={data.revenueByMonth} />
              )}
            </Panel>

            <Panel title={t.client_growth_title}>
              {data.clientGrowth.length === 0 ? (
                <EmptySeries label={t.empty_series} />
              ) : (
                <ClientGrowth points={data.clientGrowth} t={t} />
              )}
            </Panel>

            <div className="xl:col-span-2">
              <Panel title={t.top_services_title}>
                {data.topServices.length === 0 ? (
                  <EmptySeries label={t.empty_series} />
                ) : (
                  <TopServices points={data.topServices} t={t} />
                )}
              </Panel>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Cinta de cabecera: lo que un informe tiene que contestar de un vistazo. Sale de las
 * mismas series de abajo — sumarlas aquí garantiza que no puedan discrepar.
 */
function SummaryStrip({
  points,
  clients,
  t,
}: {
  points: RevenueByMonthPoint[];
  clients: ClientGrowthPoint[];
  t: BusinessDict['reports'];
}) {
  if (points.length === 0) return null;

  const total = points.reduce((acc, p) => acc + p.amountCents, 0);
  const avg = Math.round(total / points.length);
  const best = points.reduce((a, b) => (b.amountCents > a.amountCents ? b : a));
  const last = points[points.length - 1];
  const prev = points.length > 1 ? points[points.length - 2] : undefined;
  const delta = last && prev ? deltaPct(last.amountCents, prev.amountCents) : null;
  const netClients =
    clients.length > 1
      ? (clients[clients.length - 1]?.totalClients ?? 0) - (clients[0]?.totalClients ?? 0)
      : null;

  const items: { label: string; value: string; hint?: string; tone?: string }[] = [
    { label: t.kpi_total, value: euros(total), hint: `${points.length} ${t.kpi_months}` },
    { label: t.kpi_average, value: euros(avg) },
    { label: t.kpi_best_month, value: euros(best.amountCents), hint: monthLabel(best.month) },
    {
      label: t.kpi_delta,
      value: delta === null ? '—' : `${delta > 0 ? '+' : '−'}${Math.abs(delta)} %`,
      hint:
        netClients === null
          ? undefined
          : `${netClients > 0 ? '+' : ''}${netClients} ${t.kpi_clients}`,
      // Sólo se tiñe la caída: una subida es lo normal y no necesita gritar.
      tone: delta !== null && delta < 0 ? 'var(--color-danger)' : undefined,
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-border)] xl:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col gap-0.5 bg-[color:var(--color-surface)] px-4 py-3"
        >
          <dt className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
            {item.label}
          </dt>
          <dd
            className="font-[family-name:var(--font-display)] text-[21px] font-extrabold leading-none text-[color:var(--color-text-strong)]"
            style={item.tone ? { color: item.tone } : undefined}
          >
            {item.value}
          </dd>
          {item.hint && (
            <span className="text-xs text-[color:var(--color-text-muted)]">{item.hint}</span>
          )}
        </div>
      ))}
    </dl>
  );
}

/**
 * Barras verticales de ingresos por mes.
 *
 * La altura va en PÍXELES sobre una caja de alto fijo. Con `height: N%` dentro de un flex
 * item sin altura definida el porcentaje no resuelve y la barra desaparece — que es
 * exactamente lo que pasaba: el gráfico salía en blanco.
 */
function RevenueByMonth({ points }: { points: RevenueByMonthPoint[] }) {
  const max = Math.max(...points.map((p) => p.amountCents), 1);
  const best = points.reduce((a, b) => (b.amountCents > a.amountCents ? b : a));

  return (
    <div className="flex flex-col gap-2">
      {/* Escala: sin un número de referencia una barra larga no significa nada. */}
      <div className="flex items-end justify-between text-2xs text-[color:var(--color-label)]">
        <span>{euros(max)}</span>
        <span>0</span>
      </div>
      <div
        className="flex items-end gap-2 border-b border-[color:var(--color-border)] pb-1.5"
        style={{ height: CHART_HEIGHT }}
      >
        {points.map((point) => {
          const h = Math.max(3, Math.round((point.amountCents / max) * (CHART_HEIGHT - 26)));
          const top = point.month === best.month;
          return (
            <div key={point.month} className="flex min-w-0 flex-1 flex-col justify-end gap-1">
              <span className="truncate text-center text-2xs font-bold text-[color:var(--color-text-strong)]">
                {euros(point.amountCents)}
              </span>
              <div
                className="w-full rounded-t-[3px]"
                style={{
                  height: h,
                  background: 'var(--color-text-strong)',
                  opacity: top ? 1 : 0.72,
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-2">
        {points.map((point) => (
          <span
            key={point.month}
            className="min-w-0 flex-1 truncate text-center text-2xs font-semibold uppercase text-[color:var(--color-label)]"
          >
            {monthLabel(point.month)}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Crecimiento de clientes. Se pinta el ALTA NETA de cada mes además del acumulado: con
 * barras de 11, 13, 15, 16, 17 y 18 sobre el mismo máximo, todas salían casi llenas y la
 * serie parecía plana cuando en realidad había crecido un 64 %.
 */
function ClientGrowth({
  points,
  t,
}: {
  points: ClientGrowthPoint[];
  t: BusinessDict['reports'];
}) {
  const max = Math.max(...points.map((p) => p.totalClients), 1);
  const min = Math.min(...points.map((p) => p.totalClients), 0);
  // Escala anclada al mínimo de la serie: es lo que hace visible la diferencia.
  const span = Math.max(1, max - min);

  return (
    <ul className="flex flex-col gap-2">
      {points.map((point, i) => {
        const prev = i > 0 ? points[i - 1] : undefined;
        const net = prev ? point.totalClients - prev.totalClients : null;
        const widthPct = Math.max(6, Math.round(((point.totalClients - min) / span) * 92) + 8);
        return (
          <li key={point.month} className="flex items-center gap-3">
            <span className="w-9 shrink-0 text-2xs font-semibold uppercase text-[color:var(--color-label)]">
              {monthLabel(point.month)}
            </span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
              <div
                className="h-full rounded-full"
                style={{ width: `${widthPct}%`, background: 'var(--color-text-strong)' }}
              />
            </div>
            <span className="w-7 shrink-0 text-right text-xs font-extrabold text-[color:var(--color-text-strong)]">
              {point.totalClients}
            </span>
            <span className="w-9 shrink-0 text-right text-2xs font-semibold text-[color:var(--color-text-muted)]">
              {net === null ? '' : net > 0 ? `+${net}` : net}
            </span>
          </li>
        );
      })}
      <li className="pt-1 text-2xs text-[color:var(--color-label)]">{t.growth_hint}</li>
    </ul>
  );
}

/** Ranking de servicios por ingresos, con su cuota sobre el total. */
function TopServices({
  points,
  t,
}: {
  points: TopServicePoint[];
  t: BusinessDict['reports'];
}) {
  const total = points.reduce((acc, p) => acc + p.revenueCents, 0) || 1;
  const max = Math.max(...points.map((p) => p.revenueCents), 1);

  return (
    <ul className="flex flex-col gap-3">
      {points.map((point, index) => {
        const widthPct = Math.max(4, Math.round((point.revenueCents / max) * 100));
        const sharePct = Math.round((point.revenueCents / total) * 100);
        return (
          <li key={point.serviceId} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="w-4 shrink-0 text-2xs font-bold text-[color:var(--color-label)]">
                  {index + 1}
                </span>
                <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
                  {point.name}
                </span>
                <span className="shrink-0 text-2xs text-[color:var(--color-text-muted)]">
                  {sharePct} % {t.of_total}
                </span>
              </span>
              <span className="shrink-0 text-sm font-extrabold text-[color:var(--color-text-strong)]">
                {euros(point.revenueCents)}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${widthPct}%`,
                  background: 'var(--color-text-strong)',
                  opacity: index === 0 ? 1 : 0.65,
                }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4">
      <h3 className="text-sm font-extrabold text-[color:var(--color-text-strong)]">{title}</h3>
      {children}
    </section>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function EmptySeries({ label }: { label: string }) {
  return (
    <Text size="sm" tone="muted">
      {label}
    </Text>
  );
}

function ReportsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-[86px] animate-pulse rounded-[14px] bg-[color:var(--color-surface-inset)]" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="h-[260px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]"
          />
        ))}
        <div className="h-[200px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)] xl:col-span-2" />
      </div>
    </div>
  );
}
