'use client';

// figma-frame: /business/dashboard
// dashboard-view.tsx — visual PURO de business/dashboard. Recibe DashboardViewProps;
// NO importa api/ (B8, solo type-only del contrato).
//
// Qué estaba mal:
//
// · LA TENDENCIA DE INGRESOS SALÍA EN BLANCO. Las barras se dimensionaban con `height: N%`
//   dentro de un flex item sin altura definida: el porcentaje no resolvía y todas
//   colapsaban a cero. Sólo se veían los meses del eje. Ahora la altura va en píxeles.
// · LAS CIFRAS NO DECÍAN NADA. Cuatro números sueltos —"18", "2.845 €", "3", "12"— sin con
//   qué compararlos. 2.845 € es buena o mala noticia según el mes pasado, y eso no estaba.
//   Ahora cada KPI lleva su contexto y la variación del mes.
// · Media pantalla en blanco debajo del gráfico.
//
// Color: onyx para las barras y las cifras. Sólo se tiñe lo que va mal (facturas vencidas,
// caída de ingresos), que es lo único que exige una decisión.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { Text } from '@/shared/ui';
import type { DashboardViewProps } from './dashboard-view-props';

const CHART_HEIGHT = 180;

/** Formatea céntimos enteros a moneda local es-ES, sin decimales (importes de negocio). */
function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
}

/** Etiqueta corta del mes (YYYY-MM → MMM). */
function monthLabel(month: string): string {
  const [year, mm] = month.split('-');
  const date = new Date(Number(year), Number(mm) - 1, 1);
  return date.toLocaleDateString('es-ES', { month: 'short' });
}

export function DashboardView({ data, loading, error }: DashboardViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).dashboard;

  return (
    <div
      data-page-id="PAGE-R029-business-dashboard"
      data-figma-frame="R029"
      className="flex flex-col gap-5"
    >
      <header className="flex flex-col gap-1">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
          {t.title}
        </h2>
        <p className="text-sm text-[color:var(--color-text-muted)]">{t.subtitle}</p>
      </header>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <Notice>{t.error}</Notice>
      ) : !data ? (
        <Notice>{t.empty}</Notice>
      ) : (
        <>
          <KpiStrip data={data} t={t} />

          <section className="flex flex-col gap-3 rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-sm font-extrabold text-[color:var(--color-text-strong)]">
                {t.revenue_trend_title}
              </h3>
              <span className="text-xs text-[color:var(--color-text-muted)]">{t.trend_hint}</span>
            </div>
            {data.revenueTrend.length === 0 ? (
              <Text size="sm" tone="muted">
                {t.empty_trend}
              </Text>
            ) : (
              <RevenueTrend points={data.revenueTrend} currency={data.currency} />
            )}
          </section>
        </>
      )}
    </div>
  );
}

/**
 * Cinta de KPIs. Cada cifra lleva SU contexto: sin él "3 facturas pendientes" no dice si
 * hay que hacer algo hoy o no. La variación de ingresos sale de la propia serie de abajo.
 */
function KpiStrip({
  data,
  t,
}: {
  data: NonNullable<DashboardViewProps['data']>;
  t: BusinessDict['dashboard'];
}) {
  const trend = data.revenueTrend;
  const last = trend.length > 0 ? trend[trend.length - 1] : undefined;
  const prev = trend.length > 1 ? trend[trend.length - 2] : undefined;
  const delta =
    last && prev && prev.amountCents > 0
      ? Math.round(((last.amountCents - prev.amountCents) / prev.amountCents) * 100)
      : null;

  const items: { label: string; value: string; hint?: string; tone?: string }[] = [
    {
      label: t.stat_active_clients,
      value: String(data.activeClients),
    },
    {
      label: t.stat_monthly_revenue,
      value: formatMoney(data.monthlyRevenueCents, data.currency),
      hint:
        delta === null
          ? undefined
          : `${delta > 0 ? '+' : '−'}${Math.abs(delta)} % ${t.vs_previous}`,
      tone: delta !== null && delta < 0 ? 'var(--color-danger)' : undefined,
    },
    {
      label: t.stat_pending_invoices,
      value: String(data.pendingInvoices),
      // Facturas pendientes es lo único de esta cinta sobre lo que se puede actuar hoy.
      tone: data.pendingInvoices > 0 ? 'var(--color-warn)' : undefined,
    },
    {
      label: t.stat_sessions_week,
      value: String(data.sessionsThisWeek),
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
          <span className="min-h-[16px] text-xs text-[color:var(--color-text-muted)]">
            {item.hint ?? ''}
          </span>
        </div>
      ))}
    </dl>
  );
}

/**
 * Tendencia mensual. Altura en PÍXELES sobre una caja de alto fijo — con porcentajes
 * dentro de un flex sin altura definida las barras no se pintaban.
 */
function RevenueTrend({
  points,
  currency,
}: {
  points: { month: string; amountCents: number }[];
  currency: string;
}) {
  const max = Math.max(...points.map((p) => p.amountCents), 1);
  const best = points.reduce((a, b) => (b.amountCents > a.amountCents ? b : a));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end justify-between text-2xs text-[color:var(--color-label)]">
        <span>{formatMoney(max, currency)}</span>
        <span>0</span>
      </div>
      <div
        className="flex items-end gap-2 border-b border-[color:var(--color-border)] pb-1.5"
        style={{ height: CHART_HEIGHT }}
      >
        {points.map((point) => {
          const h = Math.max(3, Math.round((point.amountCents / max) * (CHART_HEIGHT - 28)));
          return (
            <div key={point.month} className="flex min-w-0 flex-1 flex-col justify-end gap-1">
              <span className="truncate text-center text-2xs font-bold text-[color:var(--color-text-strong)]">
                {formatMoney(point.amountCents, currency)}
              </span>
              <div
                className="w-full rounded-t-[3px]"
                style={{
                  height: h,
                  background: 'var(--color-text-strong)',
                  opacity: point.month === best.month ? 1 : 0.72,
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

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="h-[92px] animate-pulse rounded-[14px] bg-[color:var(--color-surface-inset)]" />
      <div className="h-[280px] animate-pulse rounded-[16px] bg-[color:var(--color-surface-inset)]" />
    </div>
  );
}
