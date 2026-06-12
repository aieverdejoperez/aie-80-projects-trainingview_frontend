'use client';

// figma-frame: /business/dashboard
// dashboard-view.tsx — visual PURO de business/dashboard. Recibe DashboardViewProps;
// NO importa api/ (B8, solo type-only del contrato). v0 estructura-antes-de-mockup:
// el rol de diseño (Laurent) refina contra el contrato estable.

import { BUSINESS_DICTIONARIES } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { Card, CardBody, CardHeader, CardTitle } from '@/shared/ui';
import { Text } from '@/shared/ui';
import type { DashboardViewProps } from './dashboard-view-props';

/** Formatea céntimos enteros a moneda local es-ES. */
function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });
}

/** Etiqueta corta del mes (YYYY-MM → MMM) para el eje de la mini-tendencia. */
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
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Negocio
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R029
          </span>
        </div>
        <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
          Dashboard
        </h2>
        <p className="text-base text-[color:var(--color-text-muted)]">
          Resumen ejecutivo de tu negocio: clientes, ingresos y actividad de la semana.
        </p>
      </header>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudieron cargar los datos del dashboard. Reintenta en unos segundos.
        </div>
      ) : !data ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          Aún no hay datos de negocio que mostrar.
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t.stat_active_clients} value={String(data.activeClients)} />
            <StatCard
              label={t.stat_monthly_revenue}
              value={formatMoney(data.monthlyRevenueCents, data.currency)}
            />
            <StatCard label={t.stat_pending_invoices} value={String(data.pendingInvoices)} />
            <StatCard label={t.stat_sessions_week} value={String(data.sessionsThisWeek)} />
          </dl>

          <Card>
            <CardHeader>
              <CardTitle>{t.revenue_trend_title}</CardTitle>
            </CardHeader>
            <CardBody>
              {data.revenueTrend.length === 0 ? (
                <Text size="sm" tone="muted">
                  Sin histórico de ingresos todavía.
                </Text>
              ) : (
                <RevenueTrend points={data.revenueTrend} currency={data.currency} />
              )}
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}

/** Tarjeta de KPI: etiqueta + valor grande. */
function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card padding="lg" elevation="sm">
      <dt className="text-xs font-medium uppercase tracking-widest text-[color:var(--color-text-muted)]">
        {label}
      </dt>
      <dd className="mt-1.5 text-3xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
        {value}
      </dd>
    </Card>
  );
}

/** Mini-tendencia: barras verticales simples con tokens (sin librería de charts). */
function RevenueTrend({
  points,
  currency,
}: {
  points: { month: string; amountCents: number }[];
  currency: string;
}) {
  const max = Math.max(...points.map((p) => p.amountCents), 1);
  return (
    <div className="flex items-end gap-2" style={{ height: '160px' }}>
      {points.map((point) => {
        const heightPct = Math.max(4, Math.round((point.amountCents / max) * 100));
        return (
          <div key={point.month} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <div className="flex w-full flex-1 items-end">
              <div
                className="w-full rounded-t bg-[color:var(--color-primary)]"
                style={{ height: `${heightPct}%` }}
                title={`${monthLabel(point.month)}: ${(point.amountCents / 100).toLocaleString(
                  'es-ES',
                  { style: 'currency', currency },
                )}`}
                aria-hidden="true"
              />
            </div>
            <span className="text-2xs font-medium uppercase text-[color:var(--color-text-faint)]">
              {monthLabel(point.month)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-[104px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
          />
        ))}
      </div>
      <div className="h-[240px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
    </div>
  );
}
