'use client';

import { AdminAlertCard } from '@/components/admin/admin-alert-card';
import {
  AdminPartnerPipeline,
  AdminPayoutAging,
  AdminSystemHealth,
  AdminTopAdvertisers,
} from '@/components/admin/admin-dashboard-blocks';
import { AdminKpiCard } from '@/components/admin/admin-kpi-card';
import { AdminShell } from '@/components/admin/admin-shell';
import {
  type AdminDashboardMetricsResponse,
  type AdminDashboardRange,
  fetchAdminDashboardMetrics,
} from '@/features/admin/api/contracts/dashboard.contract';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { logError } from '@/lib/log-error';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useState } from 'react';

// PAGE-R025.C01-dashboard-default — Dashboard plataforma con 8 KPIs + alertas + bloques.
// Detalle: R025_BACKOFFICE_SPEC.md §4.1 + PRD §22.3.1.

const RANGE_OPTIONS: Array<{ value: AdminDashboardRange; label: string }> = [
  { value: '7d', label: '7 días' },
  { value: '30d', label: '30 días' },
  { value: '90d', label: '90 días' },
];

export default function AdminDashboardPage() {
  const user = useAdminSessionStore((s) => s.user);
  const [range, setRange] = useState<AdminDashboardRange>('30d');
  const [metrics, setMetrics] = useState<AdminDashboardMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async (r: AdminDashboardRange) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminDashboardMetrics(r);
      setMetrics(data);
    } catch (err) {
      logError('admin-dashboard', err);
      setError('No se pudieron cargar las métricas. Reintenta en unos segundos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics(range);
  }, [range, loadMetrics]);

  function exportCsv() {
    if (!metrics) return;
    const rows = [
      ['kpi', 'value', 'delta_pct'],
      ['mau', metrics.kpis.mau.value, metrics.kpis.mau.deltaPct ?? ''],
      ['dau', metrics.kpis.dau.value, metrics.kpis.dau.deltaPct ?? ''],
      ['mrr_eur', metrics.kpis.mrr.value, metrics.kpis.mrr.deltaPct ?? ''],
      [
        'churn_monthly_pct',
        metrics.kpis.churnMonthly.value,
        metrics.kpis.churnMonthly.deltaPct ?? '',
      ],
      ['fill_rate_pct', metrics.kpis.fillRate.value, metrics.kpis.fillRate.deltaPct ?? ''],
      [
        'review_backlog',
        metrics.kpis.reviewBacklog.value,
        metrics.kpis.reviewBacklog.deltaPct ?? '',
      ],
      [
        'time_to_approve_min',
        metrics.kpis.timeToApproveMinutes.value,
        metrics.kpis.timeToApproveMinutes.deltaPct ?? '',
      ],
      ['fraud_rate_pct', metrics.kpis.fraudRate.value, metrics.kpis.fraudRate.deltaPct ?? ''],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tv-admin-dashboard-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell
      pageTitle="Dashboard plataforma"
      crumb={`R025 · C01${user?.name ? ` · Hola ${user.name.split(' ')[0]}` : ''}`}
    >
      <div className="flex flex-col gap-5">
        <Toolbar
          range={range}
          onRangeChange={setRange}
          onExport={exportCsv}
          disabled={loading || !metrics}
        />

        {loading && !metrics && <DashboardSkeleton />}

        {error && !loading && (
          <div
            role="alert"
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-3 text-[12.5px] text-[color:var(--color-text)]"
            data-component-id="CMP-R025.C01-DashboardError"
          >
            {error}{' '}
            <button
              type="button"
              onClick={() => void loadMetrics(range)}
              className="ml-2 underline-offset-2 hover:underline"
            >
              Reintentar
            </button>
          </div>
        )}

        {metrics && (
          <>
            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-12 lg:col-span-9">
                <div
                  className="grid grid-cols-2 gap-3 md:grid-cols-4"
                  data-component-id="CMP-R025.C01-KpisGrid"
                >
                  <AdminKpiCard
                    label="MAU"
                    value={metrics.kpis.mau.value}
                    deltaPct={metrics.kpis.mau.deltaPct}
                    sparkline={metrics.kpis.mau.sparkline}
                    href={ADMIN_ROUTES.users()}
                    hint="usuarios activos"
                  />
                  <AdminKpiCard
                    label="DAU"
                    value={metrics.kpis.dau.value}
                    deltaPct={metrics.kpis.dau.deltaPct}
                    sparkline={metrics.kpis.dau.sparkline}
                    href={ADMIN_ROUTES.users()}
                  />
                  <AdminKpiCard
                    label="MRR"
                    value={metrics.kpis.mrr.value}
                    format="currency"
                    deltaPct={metrics.kpis.mrr.deltaPct}
                    sparkline={metrics.kpis.mrr.sparkline}
                    href={ADMIN_ROUTES.billing()}
                  />
                  <AdminKpiCard
                    label="Churn mensual"
                    value={metrics.kpis.churnMonthly.value}
                    format="percent"
                    deltaPct={metrics.kpis.churnMonthly.deltaPct}
                    invertDeltaTone
                    sparkline={metrics.kpis.churnMonthly.sparkline}
                    href={ADMIN_ROUTES.billing()}
                  />
                  <AdminKpiCard
                    label="Fill rate"
                    value={metrics.kpis.fillRate.value}
                    format="percent"
                    deltaPct={metrics.kpis.fillRate.deltaPct}
                    sparkline={metrics.kpis.fillRate.sparkline}
                  />
                  <AdminKpiCard
                    label="Review backlog"
                    value={metrics.kpis.reviewBacklog.value}
                    deltaPct={metrics.kpis.reviewBacklog.deltaPct}
                    invertDeltaTone
                    sparkline={metrics.kpis.reviewBacklog.sparkline}
                    href={ADMIN_ROUTES.moderation()}
                  />
                  <AdminKpiCard
                    label="Time-to-approve"
                    value={metrics.kpis.timeToApproveMinutes.value}
                    format="minutes"
                    deltaPct={metrics.kpis.timeToApproveMinutes.deltaPct}
                    invertDeltaTone
                    sparkline={metrics.kpis.timeToApproveMinutes.sparkline}
                  />
                  <AdminKpiCard
                    label="Fraud rate"
                    value={metrics.kpis.fraudRate.value}
                    format="percent"
                    deltaPct={metrics.kpis.fraudRate.deltaPct}
                    invertDeltaTone
                    sparkline={metrics.kpis.fraudRate.sparkline}
                  />
                </div>
              </div>

              <aside
                className="col-span-12 lg:col-span-3"
                aria-label="Alertas activas"
                data-component-id="CMP-R025.C01-AlertsCol"
              >
                <div className="sticky top-3 flex flex-col gap-2 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                      Alertas activas
                    </h3>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                      Últimas 24h · ordenadas por severidad
                    </p>
                  </div>
                  {metrics.alerts.length === 0 ? (
                    <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-4 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                      Sin alertas activas
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {metrics.alerts.map((a) => (
                        <AdminAlertCard key={a.id} {...a} />
                      ))}
                    </div>
                  )}
                </div>
              </aside>
            </div>

            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-12 lg:col-span-7">
                <AdminTopAdvertisers items={metrics.topAdvertisers} />
              </div>
              <div className="col-span-12 lg:col-span-5">
                <AdminPartnerPipeline stages={metrics.partnerPipeline} />
              </div>
            </div>

            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-12 lg:col-span-5">
                <AdminPayoutAging buckets={metrics.payoutAging} />
              </div>
              <div className="col-span-12 lg:col-span-7">
                <AdminSystemHealth health={metrics.systemHealth} />
              </div>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}

function Toolbar({
  range,
  onRangeChange,
  onExport,
  disabled,
}: {
  range: AdminDashboardRange;
  onRangeChange: (r: AdminDashboardRange) => void;
  onExport: () => void;
  disabled: boolean;
}) {
  return (
    <div
      className="flex items-center justify-between gap-3"
      data-component-id="CMP-R025.C01-Toolbar"
    >
      <div
        role="group"
        aria-label="Rango temporal"
        className="inline-flex rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0.5"
      >
        {RANGE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onRangeChange(opt.value)}
            className={cn(
              'rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors',
              range === opt.value
                ? 'bg-[color:var(--color-primary)]'
                : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
            )}
            style={range === opt.value ? { color: 'rgb(255 255 255)' } : undefined}
            aria-pressed={range === opt.value}
            data-component-id={`CMP-R025.C01-RangeBtn-${opt.value}`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onExport}
        disabled={disabled}
        className="flex items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        data-component-id="CMP-R025.C01-ExportCsvBtn"
      >
        <Icon name="download" size={12} strokeWidth={2.25} />
        Export CSV
      </button>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div
      className="flex flex-col gap-3"
      aria-busy="true"
      aria-live="polite"
      data-component-id="CMP-R025.C01-DashboardSkeleton"
    >
      <div className="grid grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-[120px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
          />
        ))}
      </div>
    </div>
  );
}
