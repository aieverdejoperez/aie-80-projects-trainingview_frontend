'use client';

// figma-frame: /business/reports
// reports-view.tsx — visual PURO de business/reports. Recibe ReportsViewProps;
// NO importa api/ (B8, solo type-only del contrato). v0 estructura-antes-de-mockup:
// el rol de diseño (Laurent) refina contra el contrato estable.

import { BUSINESS_DICTIONARIES } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import { Card, CardBody, CardHeader, CardTitle } from '@/shared/ui';
import { Text } from '@/shared/ui';
import type { ClientGrowthPoint } from '../api/contracts/business-reports.contract';
import type { RevenueByMonthPoint } from '../api/contracts/business-reports.contract';
import type { TopServicePoint } from '../api/contracts/business-reports.contract';
import type { ReportsViewProps } from './reports-view-props';

/** Etiqueta corta del mes (YYYY-MM → MMM). */
function monthLabel(month: string): string {
  const [year, mm] = month.split('-');
  const date = new Date(Number(year), Number(mm) - 1, 1);
  return date.toLocaleDateString('es-ES', { month: 'short' });
}

export function ReportsView({ data, loading, error }: ReportsViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).reports;
  return (
    <div
      data-page-id="PAGE-R034-business-reports"
      data-figma-frame="R034"
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Negocio
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R034
          </span>
        </div>
        <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
          Reportes
        </h2>
        <p className="text-base text-[color:var(--color-text-muted)]">
          Evolución de tu negocio: ingresos, crecimiento de clientes y servicios top.
        </p>
      </header>

      {loading ? (
        <ReportsSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudieron cargar los reportes. Reintenta en unos segundos.
        </div>
      ) : !data ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          Aún no hay datos suficientes para generar reportes.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{t.revenue_by_month_title}</CardTitle>
            </CardHeader>
            <CardBody>
              {data.revenueByMonth.length === 0 ? (
                <EmptySeries />
              ) : (
                <RevenueByMonth points={data.revenueByMonth} />
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.client_growth_title}</CardTitle>
            </CardHeader>
            <CardBody>
              {data.clientGrowth.length === 0 ? (
                <EmptySeries />
              ) : (
                <ClientGrowth points={data.clientGrowth} />
              )}
            </CardBody>
          </Card>

          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle>{t.top_services_title}</CardTitle>
            </CardHeader>
            <CardBody>
              {data.topServices.length === 0 ? (
                <EmptySeries />
              ) : (
                <TopServices points={data.topServices} />
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}

/** Barras verticales de ingresos por mes (tokens, sin librería de charts). */
function RevenueByMonth({ points }: { points: RevenueByMonthPoint[] }) {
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

/** Barras horizontales del total acumulado de clientes por mes. */
function ClientGrowth({ points }: { points: ClientGrowthPoint[] }) {
  const max = Math.max(...points.map((p) => p.totalClients), 1);
  return (
    <ul className="flex flex-col gap-2.5">
      {points.map((point) => {
        const widthPct = Math.max(4, Math.round((point.totalClients / max) * 100));
        return (
          <li key={point.month} className="flex items-center gap-3">
            <span className="w-10 shrink-0 text-2xs font-medium uppercase text-[color:var(--color-text-faint)]">
              {monthLabel(point.month)}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
              <div
                className="h-full rounded-full bg-[color:var(--color-primary)]"
                style={{ width: `${widthPct}%` }}
                aria-hidden="true"
              />
            </div>
            <span className="w-8 shrink-0 text-right text-xs font-semibold text-[color:var(--color-text-strong)]">
              {point.totalClients}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Ranking de servicios por ingresos (lista con barra de cuota). */
function TopServices({ points }: { points: TopServicePoint[] }) {
  const max = Math.max(...points.map((p) => p.revenueCents), 1);
  return (
    <ul className="flex flex-col gap-3">
      {points.map((point, index) => {
        const widthPct = Math.max(4, Math.round((point.revenueCents / max) * 100));
        return (
          <li key={point.serviceId} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="truncate text-sm font-medium text-[color:var(--color-text)]">
                <span className="mr-2 text-[color:var(--color-text-faint)]">{index + 1}.</span>
                {point.name}
              </span>
              <span className="shrink-0 text-sm font-semibold text-[color:var(--color-text-strong)]">
                {(point.revenueCents / 100).toLocaleString('es-ES', {
                  style: 'currency',
                  currency: 'EUR',
                })}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
              <div
                className="h-full rounded-full bg-[color:var(--color-primary)]"
                style={{ width: `${widthPct}%` }}
                aria-hidden="true"
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function EmptySeries() {
  return (
    <Text size="sm" tone="muted">
      Sin datos en esta serie todavía.
    </Text>
  );
}

function ReportsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {[0, 1].map((i) => (
        <div
          key={i}
          className="h-[240px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
      <div className="h-[200px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] xl:col-span-2" />
    </div>
  );
}
