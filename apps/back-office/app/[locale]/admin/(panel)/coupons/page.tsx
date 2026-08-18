'use client';

import {
  ALL_BILLING_PLANS,
  type BillingPlan,
} from '@/features/admin/api/contracts/comm-billing.contract';
import {
  type Coupon,
  DISCOUNT_TYPE_TO_VALUE,
  type DiscountType,
  createCoupon,
  fetchCoupons,
  setCouponActive,
} from '@/features/admin/api/contracts/promo-kyc.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { useEffect, useMemo, useState } from 'react';

// Coupons admin (back-office) contra el módulo real BillingSales del BackofficeApi
// (GET/POST/PUT /backoffice/billing-sales/coupons · CouponView + Create/Update
// CouponCommand). Lista + alta + activar/pausar (PUT parcial isActive). Solo
// primitivas + tokens.

type StatusFilter = 'all' | 'active' | 'inactive';

const DISCOUNT_TYPE_LABEL: Record<DiscountType, string> = {
  Percent: '% off',
  Amount: '€ off',
};

function formatDate(value: string | null): string {
  return value ?? '—';
}

function isExpired(coupon: Coupon): boolean {
  if (!coupon.expiresOn) return false;
  const today = new Date().toISOString().slice(0, 10);
  return coupon.expiresOn < today;
}

function isDepleted(coupon: Coupon): boolean {
  return coupon.maxRedemptions !== null && coupon.redemptionCount >= coupon.maxRedemptions;
}

export default function AdminCouponsPage() {
  useRequirePermission('coupons.read');
  const [coupons, setCoupons] = useState<Coupon[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [showCreate, setShowCreate] = useState(false);

  async function reload() {
    setLoading(true);
    try {
      setCoupons(await fetchCoupons());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  const filtered = useMemo(() => {
    if (!coupons) return [];
    if (filterStatus === 'all') return coupons;
    return coupons.filter((c) => (filterStatus === 'active' ? c.isActive : !c.isActive));
  }, [coupons, filterStatus]);

  const metrics = useMemo(() => {
    const list = coupons ?? [];
    const activeCodes = list.filter((c) => c.isActive).length;
    const totalRedemptions = list.reduce((acc, c) => acc + c.redemptionCount, 0);
    const totalCapacity = list.reduce((acc, c) => acc + (c.maxRedemptions ?? 0), 0);
    const avgRedemptionRate = totalCapacity > 0 ? Math.min(1, totalRedemptions / totalCapacity) : 0;
    return {
      activeCodes,
      totalRedemptions,
      totalCodes: list.length,
      avgRedemptionRate,
    };
  }, [coupons]);

  async function handleToggleStatus(coupon: Coupon) {
    const next = !coupon.isActive;
    await setCouponActive(coupon.id, next);
    await emitAudit({
      action: next ? 'admin.coupons.activate' : 'admin.coupons.pause',
      entity: { type: 'coupon', id: coupon.id },
      severity: 'INFO',
      reason: `Licencia ${coupon.code} ${next ? 'reactivada' : 'pausada'}`,
    });
    void reload();
  }

  async function handleCreate(form: {
    code: string;
    discountType: DiscountType;
    discountValue: number;
    maxRedemptions: number;
    startsOn: string;
    expiresOn: string;
    validForPlans: BillingPlan[];
  }) {
    await createCoupon({
      code: form.code.toUpperCase(),
      discountType: DISCOUNT_TYPE_TO_VALUE[form.discountType],
      discountValue: form.discountValue,
      maxRedemptions: form.maxRedemptions > 0 ? form.maxRedemptions : null,
      startsOn: form.startsOn || null,
      expiresOn: form.expiresOn || null,
      isActive: true,
      validForPlans: form.validForPlans.length > 0 ? form.validForPlans : null,
    });
    await emitAudit({
      action: 'admin.coupons.create',
      entity: { type: 'coupon', id: form.code.toUpperCase() },
      severity: 'INFO',
      reason: `Licencia ${form.code.toUpperCase()} creada · ${DISCOUNT_TYPE_LABEL[form.discountType]} ${form.discountValue}`,
    });
    setShowCreate(false);
    void reload();
  }

  if (loading || !coupons) {
    return (
      <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        Cargando…
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {/* Métricas */}
        <div
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          data-component-id="CMP-coupons-Metrics"
        >
          <Metric label="Licencias activas" value={`${metrics.activeCodes}`} />
          <Metric label="Total licencias" value={`${metrics.totalCodes}`} />
          <Metric label="Redenciones" value={metrics.totalRedemptions.toLocaleString('es-ES')} />
          <Metric label="Uso medio" value={`${(metrics.avgRedemptionRate * 100).toFixed(1)}%`} />
        </div>

        {/* Toolbar */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
          data-component-id="CMP-coupons-Toolbar"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
              Estado:
            </span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as StatusFilter)}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] outline-none focus-visible:border-[color:var(--color-primary)]"
              data-component-id="CMP-coupons-StatusFilter"
            >
              <option value="all">Todos</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </select>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
              {filtered.length} / {coupons.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-on-primary)] transition-colors hover:bg-[color:var(--color-primary-deep)]"
            data-component-id="CMP-coupons-NewCodeBtn"
          >
            + Nueva licencia
          </button>
        </div>

        {/* Tabla */}
        <div
          className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          data-component-id="CMP-coupons-Table"
        >
          <table className="w-full min-w-[640px] text-left text-[12px]">
            <thead className="bg-[color:var(--color-surface-muted)]">
              <tr>
                <Th>Código</Th>
                <Th>Tipo</Th>
                <Th>Valor</Th>
                <Th>Vigencia</Th>
                <Th>Usos</Th>
                <Th>Planes</Th>
                <Th>Estado</Th>
                <Th>Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const expired = isExpired(c);
                const depleted = isDepleted(c);
                return (
                  <tr
                    key={c.id}
                    className="border-b border-[color:var(--color-border-soft)] last:border-b-0 hover:bg-[color:var(--color-surface-muted)]"
                    data-component-id={`CMP-coupons-Row-${c.id}`}
                  >
                    <td className="px-3 py-2">
                      <code className="font-mono text-[11.5px] font-bold text-[color:var(--color-text-strong)]">
                        {c.code}
                      </code>
                    </td>
                    <td className="px-3 py-2">
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.04em] text-[color:var(--color-text-muted)]">
                        {DISCOUNT_TYPE_LABEL[c.discountType]}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold tabular-nums text-[color:var(--color-text-strong)]">
                      {c.discountType === 'Percent' ? `${c.discountValue}%` : `€${c.discountValue}`}
                    </td>
                    <td className="px-3 py-2 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                      {formatDate(c.startsOn)} → {formatDate(c.expiresOn)}
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums">
                      {c.redemptionCount}
                      {c.maxRedemptions ? ` / ${c.maxRedemptions}` : ''}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        {c.validForPlans && c.validForPlans.length > 0 ? (
                          c.validForPlans.map((plan) => (
                            <span
                              key={plan}
                              className="rounded bg-[color:var(--color-surface-muted)] px-1 py-0.5 font-mono text-[9px] font-medium text-[color:var(--color-text-strong)] border border-[color:var(--color-border)]"
                            >
                              {plan
                                .replace('athlete_', 'ATH_')
                                .replace('coach_', 'COACH_')
                                .replace('club_', 'CLUB_')
                                .replace('center_', 'CENTER_')
                                .toUpperCase()}
                            </span>
                          ))
                        ) : (
                          <span className="font-mono text-[9px] text-[color:var(--color-text-faint)]">
                            TODOS
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge active={c.isActive} expired={expired} depleted={depleted} />
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(c)}
                        className="rounded-md border border-[color:var(--color-border)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                        data-component-id={`CMP-coupons-ToggleBtn-${c.id}`}
                      >
                        {c.isActive ? 'Pausar' : 'Reactivar'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <CreateCouponModal onClose={() => setShowCreate(false)} onSubmit={handleCreate} />
      )}
    </>
  );
}

function StatusBadge({
  active,
  expired,
  depleted,
}: {
  active: boolean;
  expired: boolean;
  depleted: boolean;
}) {
  const { bg, label } = !active
    ? { bg: 'var(--color-text-muted)', label: 'PAUSADO' }
    : expired
      ? { bg: 'var(--color-text-faint)', label: 'CADUCADO' }
      : depleted
        ? { bg: 'var(--color-primary-deep)', label: 'AGOTADO' }
        : { bg: 'var(--color-accent)', label: 'ACTIVO' };
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-[color:var(--color-on-primary)]"
      style={{ background: bg }}
    >
      {label}
    </span>
  );
}

function CreateCouponModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (form: {
    code: string;
    discountType: DiscountType;
    discountValue: number;
    maxRedemptions: number;
    startsOn: string;
    expiresOn: string;
    validForPlans: BillingPlan[];
  }) => Promise<void>;
}) {
  const [form, setForm] = useState({
    code: '',
    discountType: 'Percent' as DiscountType,
    discountValue: 10,
    maxRedemptions: 1000,
    startsOn: '',
    expiresOn: '',
    validForPlans: [] as BillingPlan[],
  });
  const [submitting, setSubmitting] = useState(false);

  const codeValid = form.code.trim().length >= 3;

  async function handleSubmit() {
    if (!codeValid || form.discountValue <= 0) return;
    setSubmitting(true);
    try {
      await onSubmit(form);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-text)_50%,transparent)] p-4"
      role="dialog"
      aria-modal="true"
      data-component-id="CMP-coupons-CreateModal"
    >
      <div className="flex w-full max-w-lg flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-lg)]">
        <h3 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
          Nueva licencia
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Código (mín. 3 · uppercase)">
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              maxLength={40}
              placeholder="TRAIN30"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
              data-component-id="CMP-coupons-CodeInput"
            />
          </Field>
          <Field label="Tipo de descuento">
            <select
              value={form.discountType}
              onChange={(e) =>
                setForm({
                  ...form,
                  discountType: e.target.value as DiscountType,
                })
              }
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
              data-component-id="CMP-coupons-TypeSelect"
            >
              <option value="Percent">% off</option>
              <option value="Amount">€ off</option>
            </select>
          </Field>
          <Field label="Valor">
            <input
              type="number"
              value={form.discountValue}
              onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })}
              min={1}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[12px] tabular-nums outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>
          <Field label="Máx. redenciones (0 = ilimitado)">
            <input
              type="number"
              value={form.maxRedemptions}
              onChange={(e) => setForm({ ...form, maxRedemptions: Number(e.target.value) })}
              min={0}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[12px] tabular-nums outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>
          <Field label="Inicio (opcional)">
            <input
              type="date"
              value={form.startsOn}
              onChange={(e) => setForm({ ...form, startsOn: e.target.value })}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>
          <Field label="Caducidad (opcional)">
            <input
              type="date"
              value={form.expiresOn}
              onChange={(e) => setForm({ ...form, expiresOn: e.target.value })}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>
          <Field label="Planes válidos (vacío = todos)">
            <select
              multiple
              size={4}
              value={form.validForPlans}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions).map(
                  (o) => o.value as BillingPlan,
                );
                setForm({ ...form, validForPlans: values });
              }}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 text-[11px] outline-none focus-visible:border-[color:var(--color-primary)] font-mono"
            >
              {ALL_BILLING_PLANS.map((plan) => (
                <option key={plan} value={plan}>
                  {plan}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-surface-muted)]"
            data-component-id="CMP-coupons-CancelBtn"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting || !codeValid || form.discountValue <= 0}
            className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-on-primary)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-40"
            data-component-id="CMP-coupons-SubmitCreateBtn"
          >
            {submitting ? 'Creando…' : 'Crear licencia'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      {children}
    </label>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-3 py-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
      {children}
    </th>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 shadow-[var(--shadow-sm)]">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold leading-none tracking-[-0.015em] tabular-nums text-[color:var(--color-text-strong)]">
        {value}
      </div>
    </div>
  );
}
