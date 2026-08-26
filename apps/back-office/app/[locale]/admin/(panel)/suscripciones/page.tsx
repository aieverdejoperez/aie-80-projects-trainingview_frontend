'use client';

import { AdminMakerCheckerModal } from '@/components/admin/admin-maker-checker-modal';
import { AdminSubscriptionGrantModal } from '@/components/admin/admin-subscription-grant-modal';
import { AdminSubscriptionOverrideModal } from '@/components/admin/admin-subscription-override-modal';
import {
  type BillingAdmin,
  type BillingPlan,
  type RefundRequest,
  fetchBillingAdmin,
  postRefundDecide,
  postSubscriptionGrant,
  postSubscriptionOverride,
} from '@/features/admin/api/contracts/comm-billing.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useHasPermission, useRequirePermission } from '@/lib/admin/use-require-permission';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { SubscriptionsNavTabs } from './_components/subscriptions-nav-tabs';

// PAGE-R025.C13-billing — Suscripciones + cola refunds + Stripe Connect status + MRR sparkline.
// PCI compliance: NO recogemos datos de tarjeta. Stripe handles via webhooks.

const STATUS_TONE: Record<string, { bg: string; label: string }> = {
  active: { bg: 'var(--color-accent)', label: 'ACTIVO' },
  trial: { bg: 'var(--color-primary)', label: 'TRIAL' },
  past_due: { bg: 'var(--color-primary-deep)', label: 'PAST DUE' },
  cancelled: { bg: 'var(--color-text-muted)', label: 'CANCELLED' },
  incomplete: { bg: 'var(--color-primary-deep)', label: 'INCOMPLETE' },
  paused: { bg: 'var(--color-text-muted)', label: 'PAUSED' },
};

export default function AdminBillingPage() {
  useRequirePermission('billing.read');
  const canManageBilling = useHasPermission('billing.subscription_override');
  const [data, setData] = useState<BillingAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [refundModal, setRefundModal] = useState<RefundRequest | null>(null);
  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [overrideModal, setOverrideModal] = useState<{
    id: string;
    userEmail: string;
    plan: BillingPlan;
  } | null>(null);

  async function reload() {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchBillingAdmin());
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  const filteredSubs = useMemo(() => {
    if (!data) return [];
    if (filterStatus === 'all') return data.subscriptions;
    return data.subscriptions.filter((s) => s.status === filterStatus);
  }, [data, filterStatus]);

  async function handleQuickRefundDecide(refund: RefundRequest, decision: 'approve' | 'reject') {
    await postRefundDecide(refund.id, decision, `Quick ${decision} desde admin panel`);
    await emitAudit({
      action:
        decision === 'approve' ? 'admin.billing.refund_approve' : 'admin.billing.refund_reject',
      entity: { type: 'refund', id: refund.id },
      severity: 'WARN',
      reason: `Refund ${refund.id} (€${refund.amountEur}) ${decision} para ${refund.userEmail}`,
    });
    void reload();
  }

  async function handleMakerCheckerRefund(params: { reason: string }) {
    if (!refundModal) return;
    await postRefundDecide(refundModal.id, 'approve', params.reason);
    await emitAudit({
      action: 'admin.billing.refund_approve',
      entity: { type: 'refund', id: refundModal.id },
      severity: 'CRITICAL',
      reason: `Maker-checker refund €${refundModal.amountEur}: ${params.reason}`,
    });
    void reload();
  }

  async function handleSubscriptionOverride(params: {
    newPlan: BillingPlan;
    reason: string;
    couponCode?: string;
  }) {
    if (!overrideModal) return;
    await postSubscriptionOverride(overrideModal.id, {
      newPlan: params.newPlan,
      reason: params.reason,
      couponCode: params.couponCode,
    });
    await emitAudit({
      action: 'admin.billing.subscription_override',
      entity: { type: 'subscription', id: overrideModal.id },
      severity: 'CRITICAL',
      reason: `Cambio manual de plan (${overrideModal.plan} → ${params.newPlan}) para ${overrideModal.userEmail}: ${params.reason}`,
    });
    void reload();
  }

  async function handleSubscriptionGrant(params: {
    userId: string;
    userEmail?: string;
    plan: BillingPlan;
    reason: string;
  }) {
    await postSubscriptionGrant(params.userId, {
      plan: params.plan,
      reason: params.reason,
    });
    await emitAudit({
      action: 'admin.billing.subscription_grant',
      entity: { type: 'user', id: params.userId },
      severity: 'CRITICAL',
      reason: `Concesión manual de suscripción (${params.plan}) sin pago para ${params.userEmail ?? params.userId}: ${params.reason}`,
    });
    void reload();
  }

  if (loading) {
    return (
      <>
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </>
    );
  }

  if (error || !data) {
    return (
      <div className="flex h-32 flex-col items-center justify-center gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-olive)]">
        <p>Error al cargar datos de suscripciones</p>
        <button
          type="button"
          onClick={() => void reload()}
          className="rounded border border-[color:var(--color-primary-deep)] px-3 py-1 transition-colors hover:bg-[color:var(--color-primary-deep)] hover:text-white"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        <SubscriptionsNavTabs />

        {/* Métricas */}
        <div className="grid grid-cols-6 gap-3" data-component-id="CMP-R025.C13-Metrics">
          <Metric label="MRR" value={`€${(data.metrics.mrrEur / 1000).toFixed(1)}k`} />
          <Metric label="ARR" value={`€${(data.metrics.arrEur / 1000).toFixed(0)}k`} />
          <Metric label="Activas" value={`${data.metrics.activeSubscriptions}`} />
          <Metric label="Trials" value={`${data.metrics.trialSubscriptions}`} />
          <Metric
            label="Cancel 30d"
            value={`${data.metrics.cancelledLast30d}`}
            tone={data.metrics.cancelledLast30d > 20 ? 'danger' : 'neutral'}
          />
          <Metric
            label="Refunds pend."
            value={`€${data.metrics.refundsPendingEur.toFixed(0)}`}
            tone={data.metrics.refundsPendingEur > 500 ? 'danger' : 'neutral'}
          />
        </div>

        {/* MRR sparkline */}
        <MrrChart series={data.mrrSeries30d} />

        {/* Refunds pendientes */}
        {data.refunds.filter((r) => r.status === 'pending').length > 0 && (
          <section
            className="rounded-xl border border-[color:var(--color-primary-deep)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C13-Refunds"
          >
            <header className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] px-4 py-3">
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                  Cola refunds pendientes
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Refunds &gt;€100 requieren maker-checker (4-eyes)
                </p>
              </div>
              <span
                className="rounded-sm bg-[color:var(--color-primary-deep)] px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em]"
                style={{ color: 'rgb(255 255 255)' }}
              >
                {data.refunds.filter((r) => r.status === 'pending').length} pendientes
              </span>
            </header>
            <ul>
              {data.refunds
                .filter((r) => r.status === 'pending')
                .map((r) => (
                  <li
                    key={r.id}
                    className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3 last:border-b-0"
                    data-component-id={`CMP-R025.C13-RefundItem-${r.id}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <code className="font-mono text-[11.5px] font-semibold text-[color:var(--color-text-strong)]">
                          {r.id}
                        </code>
                        <span className="font-[family-name:var(--font-display)] text-[15px] font-bold tracking-[-0.015em] text-[color:var(--color-olive)] tabular-nums">
                          €{r.amountEur.toFixed(2)}
                        </span>
                        {r.requiresMakerChecker && (
                          <span
                            className="rounded-sm bg-[color:var(--color-primary-deep)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                            style={{ color: 'rgb(255 255 255)' }}
                          >
                            4-EYES
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[12px] text-[color:var(--color-text)]">
                        {r.userEmail} · invoice {r.invoiceId}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[color:var(--color-text-muted)]">
                        Motivo: {r.reason}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleQuickRefundDecide(r, 'reject')}
                        className="rounded-md border border-[color:var(--color-border)] px-2.5 py-1 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                        data-component-id={`CMP-R025.C13-RejectBtn-${r.id}`}
                      >
                        Rechazar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (r.requiresMakerChecker) {
                            setRefundModal(r);
                          } else {
                            void handleQuickRefundDecide(r, 'approve');
                          }
                        }}
                        className="rounded-md bg-[color:var(--color-primary)] px-2.5 py-1 text-[11px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
                        style={{ color: 'rgb(255 255 255)' }}
                        data-component-id={`CMP-R025.C13-ApproveBtn-${r.id}`}
                      >
                        {r.requiresMakerChecker ? 'Lanzar 4-eyes' : 'Aprobar'}
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        )}

        {/* Suscripciones tabla */}
        <section
          className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C13-Subscriptions"
        >
          <header className="flex items-center justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3">
            <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Suscripciones ({filteredSubs.length}/{data.subscriptions.length})
            </h3>
            <div className="flex items-center gap-2">
              <Link
                href={ADMIN_ROUTES.suscripciones.plans()}
                className="flex items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1 text-[11.5px] font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                data-component-id="CMP-R025.C13-PlansLinkBtn"
              >
                <Icon name="star" size={14} />
                Planes y Precios
              </Link>
              {canManageBilling && (
                <button
                  type="button"
                  onClick={() => setGrantModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-3 py-1 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)] text-[color:var(--color-on-primary)] shadow-sm"
                  data-component-id="CMP-R025.C13-GrantBtn"
                >
                  <Icon name="plus" size={14} />
                  Añadir suscripción
                </button>
              )}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] outline-none focus-visible:border-[color:var(--color-primary)]"
                data-component-id="CMP-R025.C13-StatusFilter"
              >
                <option value="all">Todas</option>
                <option value="active">Active</option>
                <option value="trial">Trial</option>
                <option value="past_due">Past due</option>
                <option value="cancelled">Cancelled</option>
                <option value="paused">Paused</option>
                <option value="incomplete">Incomplete</option>
              </select>
            </div>
          </header>
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[color:var(--color-surface-muted)]">
              <tr>
                <Th>Email</Th>
                <Th>Plan</Th>
                <Th>Status</Th>
                <Th>MRR</Th>
                <Th>Renews</Th>
                <Th>Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {filteredSubs.map((s) => (
                <tr
                  key={s.id}
                  className="border-b border-[color:var(--color-border-soft)] last:border-b-0 hover:bg-[color:var(--color-surface-muted)]"
                  data-component-id={`CMP-R025.C13-SubRow-${s.id}`}
                >
                  <td className="px-3 py-2">
                    <span className="font-mono text-[11px]">{s.userEmail}</span>
                  </td>
                  <td className="px-3 py-2">
                    <code className="font-mono text-[11px] font-semibold uppercase tracking-[0.04em] text-[color:var(--color-text-strong)]">
                      {s.plan}
                    </code>
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className="rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                      style={{
                        background: STATUS_TONE[s.status]?.bg ?? 'var(--color-text-muted)',
                        color: 'rgb(255 255 255)',
                      }}
                    >
                      {STATUS_TONE[s.status]?.label ?? s.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono tabular-nums">€{s.mrrEur.toFixed(2)}</td>
                  <td className="px-3 py-2 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                    {s.renewsAt ? new Date(s.renewsAt).toLocaleDateString('es-ES') : '—'}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() =>
                        setOverrideModal({
                          id: s.id,
                          userEmail: s.userEmail,
                          plan: s.plan,
                        })
                      }
                      className="rounded-md border border-[color:var(--color-border)] px-2.5 py-1 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                    >
                      Gestionar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Stripe Connect orgs */}
        <section
          className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C13-Connect"
        >
          <header className="border-b border-[color:var(--color-border-soft)] px-4 py-3">
            <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Stripe Connect · Organizaciones
            </h3>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              KYB obligatorio antes de payouts
            </p>
          </header>
          <ul>
            {data.connect.map((c) => (
              <li
                key={c.orgId}
                className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-2.5 last:border-b-0"
                data-component-id={`CMP-R025.C13-ConnectItem-${c.orgId}`}
              >
                <div>
                  <div className="text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
                    {c.orgName}
                  </div>
                  <code className="font-mono text-[10px] text-[color:var(--color-text-muted)]">
                    {c.stripeAccountId}
                  </code>
                </div>
                <ConnectBadge
                  ok={c.detailsSubmitted}
                  label={c.detailsSubmitted ? 'KYB ✓' : 'KYB ✗'}
                />
                <ConnectBadge
                  ok={c.chargesEnabled}
                  label={c.chargesEnabled ? 'Charges ✓' : 'Charges ✗'}
                />
                <ConnectBadge
                  ok={c.payoutsEnabled}
                  label={c.payoutsEnabled ? 'Payouts ✓' : 'Payouts ✗'}
                />
              </li>
            ))}
          </ul>
        </section>

        {/* PCI compliance hint */}
        <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
          🔒 PCI-DSS: este panel NO accede a datos de tarjeta. Refunds y card edits via Stripe
          hosted checkout.
        </div>
      </div>

      <AdminMakerCheckerModal
        open={refundModal !== null}
        onOpenChange={(o) => !o && setRefundModal(null)}
        title={
          refundModal
            ? `Refund €${refundModal.amountEur.toFixed(2)} · ${refundModal.userEmail}`
            : ''
        }
        description={
          refundModal
            ? `Aprobar refund implica devolución vía Stripe + ajuste VeriFactu hash chain. Requiere segundo aprobador. Motivo cliente: "${refundModal.reason}"`
            : ''
        }
        confirmLabel="Lanzar 4-eyes approval"
        destructive
        onConfirm={handleMakerCheckerRefund}
      />

      <AdminSubscriptionOverrideModal
        open={overrideModal !== null}
        onOpenChange={(o) => !o && setOverrideModal(null)}
        title={overrideModal ? `Gestionar suscripción · ${overrideModal.userEmail}` : ''}
        description="Forzar un cambio manual de plan ignora el checkout de Stripe y el estado de trial. Utilizar sólo para resolver incidencias."
        currentPlan={overrideModal?.plan}
        onConfirm={handleSubscriptionOverride}
      />

      <AdminSubscriptionGrantModal
        open={grantModalOpen}
        onOpenChange={setGrantModalOpen}
        onConfirm={handleSubscriptionGrant}
      />
    </>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-3 py-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
      {children}
    </th>
  );
}

function ConnectBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className="rounded-sm px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
      style={{
        background: ok ? 'var(--color-accent)' : 'var(--color-primary-deep)',
        color: 'rgb(255 255 255)',
      }}
    >
      {label}
    </span>
  );
}

function MrrChart({ series }: { series: Array<{ date: string; mrrEur: number }> }) {
  if (series.length === 0) return null;
  const W = 800;
  const H = 80;
  const PAD = 4;
  const max = Math.max(...series.map((p) => p.mrrEur));
  const min = Math.min(...series.map((p) => p.mrrEur));
  const range = max - min || 1;
  const step = (W - PAD * 2) / (series.length - 1);
  const points = series.map((p, i) => {
    const x = PAD + i * step;
    const y = H - PAD - ((p.mrrEur - min) / range) * (H - PAD * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const path = `M${points.join(' L')}`;
  const areaPath = `${path} L${(PAD + (series.length - 1) * step).toFixed(1)},${H - PAD} L${PAD},${H - PAD} Z`;
  const last = series[series.length - 1]!;
  const first = series[0]!;
  const trend = ((last.mrrEur - first.mrrEur) / first.mrrEur) * 100;
  return (
    <div
      className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
      data-component-id="CMP-R025.C13-MrrChart"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
            MRR · 30 días
          </h3>
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            Recurring revenue trend
          </p>
        </div>
        <span
          className={cn(
            'rounded-sm px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums',
            trend >= 0 ? 'bg-[color:var(--color-accent)]' : 'bg-[color:var(--color-primary-deep)]',
          )}
          style={{ color: 'rgb(255 255 255)' }}
        >
          {trend >= 0 ? '↑' : '↓'} {Math.abs(trend).toFixed(1)}%
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-3 w-full"
        role="img"
        aria-label={`MRR trend ${first.mrrEur} a ${last.mrrEur}`}
      >
        <path
          d={areaPath}
          fill="color-mix(in srgb, var(--color-primary) 12%, transparent)"
          stroke="none"
        />
        <path d={path} fill="none" stroke="var(--color-primary)" strokeWidth={1.5} />
        <circle
          cx={(PAD + (series.length - 1) * step).toFixed(1)}
          cy={(H - PAD - ((last.mrrEur - min) / range) * (H - PAD * 2)).toFixed(1)}
          r={3}
          fill="var(--color-primary)"
        />
      </svg>
    </div>
  );
}

function Metric({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'danger';
}) {
  const color = tone === 'danger' ? 'var(--color-primary-deep)' : 'var(--color-text-strong)';
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 shadow-[var(--shadow-sm)]">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div
        className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold leading-none tracking-[-0.015em] tabular-nums"
        style={{ color }}
      >
        {value}
      </div>
    </div>
  );
}
