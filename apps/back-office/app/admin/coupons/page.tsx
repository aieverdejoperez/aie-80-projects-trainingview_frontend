'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type CouponsAdmin,
  type PromoCode,
  fetchCouponsAdmin,
  patchPromoCodeStatus,
  postCreatePromoCode,
} from '@/features/admin/api/contracts/promo-kyc.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { useEffect, useMemo, useState } from 'react';

// PAGE-R025.C14-coupons — CRUD promo_codes + métricas redención + ROI.

const STATUS_TONE: Record<PromoCode['status'], { bg: string; label: string }> = {
  active: { bg: 'var(--color-accent)', label: 'ACTIVE' },
  paused: { bg: 'var(--color-text-muted)', label: 'PAUSED' },
  expired: { bg: 'var(--color-text-faint)', label: 'EXPIRED' },
  depleted: { bg: 'var(--color-primary-deep)', label: 'DEPLETED' },
};

const TYPE_LABEL: Record<PromoCode['type'], string> = {
  percentage: '% off',
  fixed: '€ off',
  trial_extend: 'trial +N días',
  bundle_unlock: 'bundle unlock',
};

export default function AdminCouponsPage() {
  useRequirePermission('coupons.read');
  const [data, setData] = useState<CouponsAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showCreate, setShowCreate] = useState(false);

  async function reload() {
    setLoading(true);
    try {
      setData(await fetchCouponsAdmin());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  const filtered = useMemo(() => {
    if (!data) return [];
    if (filterStatus === 'all') return data.codes;
    return data.codes.filter((c) => c.status === filterStatus);
  }, [data, filterStatus]);

  async function handleToggleStatus(code: PromoCode) {
    const next = code.status === 'active' ? 'paused' : 'active';
    if (code.status !== 'active' && code.status !== 'paused') return;
    await patchPromoCodeStatus(code.id, next);
    await emitAudit({
      action: next === 'paused' ? 'admin.coupons.pause' : 'admin.coupons.activate',
      entity: { type: 'promo_code', id: code.id },
      severity: 'INFO',
      reason: `Promo ${code.code} ${next === 'paused' ? 'pausado' : 'reactivado'}`,
    });
    void reload();
  }

  async function handleCreate(form: {
    code: string;
    type: PromoCode['type'];
    value: number;
    days: number;
    maxUses: number;
    plansCsv: string;
    newUsersOnly: boolean;
  }) {
    const now = new Date();
    const until = new Date(now.getTime() + form.days * 86400000);
    await postCreatePromoCode({
      code: form.code.toUpperCase(),
      type: form.type,
      value: form.value,
      validFrom: now.toISOString(),
      validUntil: until.toISOString(),
      maxUses: form.maxUses > 0 ? form.maxUses : null,
      maxUsesPerUser: 1,
      plans: form.plansCsv ? form.plansCsv.split(',').map((p) => p.trim()) : null,
      newUsersOnly: form.newUsersOnly,
    });
    await emitAudit({
      action: 'admin.coupons.create',
      entity: { type: 'promo_code', id: form.code.toUpperCase() },
      severity: 'INFO',
      reason: `Promo ${form.code.toUpperCase()} creado · ${form.type} ${form.value} · ${form.days}d vigencia`,
    });
    setShowCreate(false);
    void reload();
  }

  if (loading || !data) {
    return (
      <AdminShell pageTitle="Cupones" crumb="R025 · C14">
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell pageTitle="Cupones" crumb="R025 · C14">
      <div className="flex flex-col gap-4">
        {/* Métricas */}
        <div className="grid grid-cols-4 gap-3" data-component-id="CMP-R025.C14-Metrics">
          <Metric label="Active codes" value={`${data.metrics.activeCodes}`} />
          <Metric
            label="Redenciones 30d"
            value={data.metrics.totalRedemptions30d.toLocaleString('es-ES')}
          />
          <Metric
            label="Discount 30d"
            value={`€${data.metrics.totalDiscountEur30d.toLocaleString('es-ES')}`}
          />
          <Metric
            label="Avg redemption"
            value={`${(data.metrics.avgRedemptionRate * 100).toFixed(1)}%`}
          />
        </div>

        {/* Toolbar */}
        <div
          className="flex items-center justify-between gap-3 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
          data-component-id="CMP-R025.C14-Toolbar"
        >
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
              Status:
            </span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] outline-none focus-visible:border-[color:var(--color-primary)]"
              data-component-id="CMP-R025.C14-StatusFilter"
            >
              <option value="all">Todos</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="depleted">Depleted</option>
              <option value="expired">Expired</option>
            </select>
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
              {filtered.length} / {data.codes.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
            style={{ color: 'rgb(255 255 255)' }}
            data-component-id="CMP-R025.C14-NewCodeBtn"
          >
            + Nuevo código
          </button>
        </div>

        {/* Tabla */}
        <div
          className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C14-Table"
        >
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[color:var(--color-surface-muted)]">
              <tr>
                <Th>Código</Th>
                <Th>Tipo</Th>
                <Th>Valor</Th>
                <Th>Vigencia</Th>
                <Th>Uses</Th>
                <Th>Status</Th>
                <Th>Redención</Th>
                <Th>Revenue</Th>
                <Th>Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const validUntil = new Date(c.validUntil);
                const daysLeft = Math.ceil((validUntil.getTime() - Date.now()) / 86400000);
                return (
                  <tr
                    key={c.id}
                    className="border-b border-[color:var(--color-border-soft)] last:border-b-0 hover:bg-[color:var(--color-surface-muted)]"
                    data-component-id={`CMP-R025.C14-Row-${c.id}`}
                  >
                    <td className="px-3 py-2">
                      <div className="flex flex-col">
                        <code className="font-mono text-[11.5px] font-bold text-[color:var(--color-text-strong)]">
                          {c.code}
                        </code>
                        {c.campaignName && (
                          <span className="text-[10px] text-[color:var(--color-text-muted)]">
                            {c.campaignName}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.04em] text-[color:var(--color-text-muted)]">
                        {TYPE_LABEL[c.type]}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold tabular-nums text-[color:var(--color-text-strong)]">
                      {c.type === 'percentage'
                        ? `${c.value}%`
                        : c.type === 'fixed'
                          ? `€${c.value}`
                          : c.type === 'trial_extend'
                            ? `+${c.value}d`
                            : `${c.value}d unlock`}
                    </td>
                    <td className="px-3 py-2 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                      {daysLeft > 0 ? `${daysLeft}d` : `-${Math.abs(daysLeft)}d`}
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums">
                      {c.currentUses}
                      {c.maxUses ? ` / ${c.maxUses}` : ''}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className="rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                        style={{
                          background: STATUS_TONE[c.status].bg,
                          color: 'rgb(255 255 255)',
                        }}
                      >
                        {STATUS_TONE[c.status].label}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums">
                      {(c.redemptionRate * 100).toFixed(1)}%
                    </td>
                    <td className="px-3 py-2 font-mono tabular-nums text-[color:var(--color-accent)]">
                      €{c.revenueImpactEur.toLocaleString('es-ES')}
                    </td>
                    <td className="px-3 py-2">
                      {(c.status === 'active' || c.status === 'paused') && (
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(c)}
                          className="rounded-md border border-[color:var(--color-border)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                          data-component-id={`CMP-R025.C14-ToggleBtn-${c.id}`}
                        >
                          {c.status === 'active' ? 'Pausar' : 'Reactivar'}
                        </button>
                      )}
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
    </AdminShell>
  );
}

function CreateCouponModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (form: {
    code: string;
    type: PromoCode['type'];
    value: number;
    days: number;
    maxUses: number;
    plansCsv: string;
    newUsersOnly: boolean;
  }) => Promise<void>;
}) {
  const [form, setForm] = useState({
    code: '',
    type: 'percentage' as PromoCode['type'],
    value: 10,
    days: 30,
    maxUses: 1000,
    plansCsv: '',
    newUsersOnly: false,
  });
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!form.code.trim() || form.value <= 0) return;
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
      data-component-id="CMP-R025.C14-CreateModal"
    >
      <div className="flex w-full max-w-lg flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-lg)]">
        <h3 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
          Nuevo código promocional
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Código (uppercase)">
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              maxLength={40}
              placeholder="TRAIN30"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
              data-component-id="CMP-R025.C14-CodeInput"
            />
          </Field>
          <Field label="Tipo">
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as PromoCode['type'] })}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
              data-component-id="CMP-R025.C14-TypeSelect"
            >
              <option value="percentage">% off</option>
              <option value="fixed">€ off</option>
              <option value="trial_extend">trial +N días</option>
              <option value="bundle_unlock">bundle unlock</option>
            </select>
          </Field>
          <Field label="Valor">
            <input
              type="number"
              value={form.value}
              onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
              min={1}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[12px] tabular-nums outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>
          <Field label="Vigencia (días)">
            <input
              type="number"
              value={form.days}
              onChange={(e) => setForm({ ...form, days: Number(e.target.value) })}
              min={1}
              max={365}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[12px] tabular-nums outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>
          <Field label="Max uses (0 = ilimitado)">
            <input
              type="number"
              value={form.maxUses}
              onChange={(e) => setForm({ ...form, maxUses: Number(e.target.value) })}
              min={0}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[12px] tabular-nums outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>
          <Field label="Planes (csv · vacío = todos)">
            <input
              type="text"
              value={form.plansCsv}
              onChange={(e) => setForm({ ...form, plansCsv: e.target.value })}
              placeholder="athlete_premium,coach_pro"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[11px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-[12px]">
          <input
            type="checkbox"
            checked={form.newUsersOnly}
            onChange={(e) => setForm({ ...form, newUsersOnly: e.target.checked })}
            className="accent-[color:var(--color-primary)]"
          />
          Solo nuevos usuarios
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-surface-muted)]"
            data-component-id="CMP-R025.C14-CancelBtn"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting || !form.code.trim() || form.value <= 0}
            className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-40"
            style={{ color: 'rgb(255 255 255)' }}
            data-component-id="CMP-R025.C14-SubmitCreateBtn"
          >
            {submitting ? 'Creando…' : 'Crear código'}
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
      <div
        className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold leading-none tracking-[-0.015em] tabular-nums"
        style={{ color: 'var(--color-text-strong)' }}
      >
        {value}
      </div>
    </div>
  );
}
