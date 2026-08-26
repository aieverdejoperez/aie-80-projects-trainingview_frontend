'use client';

import {
  ALL_BILLING_PLANS,
  type BillingPlan,
  type SubscriptionPlanCatalogItem,
  type SubscriptionPlanCategory,
  createSubscriptionPlan,
  fetchSubscriptionPlans,
  updateSubscriptionPlan,
} from '@/features/admin/api/contracts/comm-billing.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission, useRequirePermission } from '@/lib/admin/use-require-permission';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useMemo, useState } from 'react';
import { SubscriptionsNavTabs } from '../_components/subscriptions-nav-tabs';

const CATEGORY_LABEL: Record<SubscriptionPlanCategory, string> = {
  athlete: 'Deportistas',
  coach: 'Coaches',
  health: 'Salud / Fisioterapia',
  club: 'Clubes',
  center: 'Centros Deportivos',
};

const CATEGORY_TONE: Record<SubscriptionPlanCategory, string> = {
  athlete: 'bg-blue-500/10 text-blue-700 border-blue-200',
  coach: 'bg-purple-500/10 text-purple-700 border-purple-200',
  health: 'bg-emerald-500/10 text-emerald-700 border-emerald-200',
  club: 'bg-amber-500/10 text-amber-700 border-amber-200',
  center: 'bg-rose-500/10 text-rose-700 border-rose-200',
};

export default function AdminSubscriptionPlansPage() {
  useRequirePermission('billing.read');
  const canManageBilling = useHasPermission('billing.subscription_override');

  const [plans, setPlans] = useState<SubscriptionPlanCatalogItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [editModalPlan, setEditModalPlan] = useState<SubscriptionPlanCatalogItem | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  async function reload() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSubscriptionPlans();
      setPlans(res);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  const filteredPlans = useMemo(() => {
    if (!plans) return [];
    return plans.filter((p) => {
      if (filterCategory !== 'all' && p.category !== filterCategory) return false;
      if (filterStatus === 'active' && !p.isActive) return false;
      if (filterStatus === 'inactive' && p.isActive) return false;
      return true;
    });
  }, [plans, filterCategory, filterStatus]);

  const metrics = useMemo(() => {
    if (!plans) return { activeCount: 0, totalCount: 0, avgPrice: 0, totalSubs: 0 };
    const activePlans = plans.filter((p) => p.isActive);
    const totalSubs = plans.reduce((acc, p) => acc + p.activeSubscribersCount, 0);
    const sumPrices = activePlans.reduce((acc, p) => acc + p.monthlyPriceEur, 0);
    const avgPrice = activePlans.length > 0 ? sumPrices / activePlans.length : 0;
    return {
      activeCount: activePlans.length,
      totalCount: plans.length,
      avgPrice,
      totalSubs,
    };
  }, [plans]);

  async function handleToggleActive(plan: SubscriptionPlanCatalogItem) {
    const nextActive = !plan.isActive;
    await updateSubscriptionPlan(plan.id, { isActive: nextActive });
    await emitAudit({
      action: nextActive ? 'admin.billing.plan_activate' : 'admin.billing.plan_deactivate',
      entity: { type: 'plan', id: plan.code },
      severity: 'WARN',
      reason: `Plan ${plan.name} (${plan.code}) ${nextActive ? 'reactivado' : 'desactivado'}`,
    });
    void reload();
  }

  async function handleSaveEdit(updated: Partial<SubscriptionPlanCatalogItem>) {
    if (!editModalPlan) return;
    await updateSubscriptionPlan(editModalPlan.id, updated);
    await emitAudit({
      action: 'admin.billing.plan_update',
      entity: { type: 'plan', id: editModalPlan.code },
      severity: 'INFO',
      reason: `Plan ${editModalPlan.name} actualizado: Precios (€${updated.monthlyPriceEur ?? editModalPlan.monthlyPriceEur}/m, €${updated.yearlyPriceEur ?? editModalPlan.yearlyPriceEur}/a)`,
    });
    setEditModalPlan(null);
    void reload();
  }

  async function handleCreate(newPlan: {
    code: BillingPlan;
    name: string;
    description: string;
    category: SubscriptionPlanCategory;
    monthlyPriceEur: number;
    yearlyPriceEur: number;
    stripePriceIdMonthly: string | null;
    stripePriceIdYearly: string | null;
    maxClients: number | null;
    features: string[];
  }) {
    await createSubscriptionPlan({
      ...newPlan,
      currency: 'EUR',
      isActive: true,
    });
    await emitAudit({
      action: 'admin.billing.plan_create',
      entity: { type: 'plan', id: newPlan.code },
      severity: 'INFO',
      reason: `Nuevo plan de suscripción creado: ${newPlan.name} (${newPlan.code})`,
    });
    setCreateModalOpen(false);
    void reload();
  }

  if (loading) {
    return (
      <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        Cargando planes de suscripción...
      </div>
    );
  }

  if (error || !plans) {
    return (
      <div className="flex h-32 flex-col items-center justify-center gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-olive)]">
        <p>Error al cargar el catálogo de planes</p>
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
        {/* Pestañas de navegación */}
        <SubscriptionsNavTabs />

        {/* Métricas del Catálogo de Planes */}
        <div
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          data-component-id="CMP-Plans-Metrics"
        >
          <Metric label="Planes activos" value={`${metrics.activeCount} / ${metrics.totalCount}`} />
          <Metric label="Categorías" value="5 segmentos" />
          <Metric label="Precio medio / mes" value={`€${metrics.avgPrice.toFixed(2)}`} />
          <Metric label="Suscriptores totales" value={metrics.totalSubs.toLocaleString('es-ES')} />
        </div>

        {/* Barra de Filtros y Acciones */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 py-3 shadow-[var(--shadow-sm)]"
          data-component-id="CMP-Plans-Toolbar"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
                Categoría:
              </span>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[11px] outline-none focus-visible:border-[color:var(--color-primary)]"
                data-component-id="CMP-Plans-CategoryFilter"
              >
                <option value="all">Todas ({plans.length})</option>
                <option value="athlete">Deportistas</option>
                <option value="coach">Coaches</option>
                <option value="health">Salud / Fisioterapia</option>
                <option value="club">Clubes</option>
                <option value="center">Centros Deportivos</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
                Estado:
              </span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[11px] outline-none focus-visible:border-[color:var(--color-primary)]"
                data-component-id="CMP-Plans-StatusFilter"
              >
                <option value="all">Todos</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
              </select>
            </div>

            <span className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
              Mostrando {filteredPlans.length} planes
            </span>
          </div>

          {canManageBilling && (
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="flex items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-on-primary)] transition-colors hover:bg-[color:var(--color-primary-deep)] shadow-sm"
              data-component-id="CMP-Plans-NewPlanBtn"
            >
              <Icon name="plus" size={14} />
              Añadir Plan
            </button>
          )}
        </div>

        {/* Tabla de Planes */}
        <div
          className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          data-component-id="CMP-Plans-Table"
        >
          <table className="w-full min-w-[760px] text-left text-[12.5px]">
            <thead className="bg-[color:var(--color-surface-muted)]">
              <tr>
                <Th>Plan & Código</Th>
                <Th>Categoría</Th>
                <Th>Precio Mensual</Th>
                <Th>Precio Anual</Th>
                <Th>Stripe Price IDs</Th>
                <Th>Suscriptores</Th>
                <Th>Estado</Th>
                <Th>Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {filteredPlans.map((plan) => {
                const yearlyDiscount =
                  plan.monthlyPriceEur > 0
                    ? Math.round((1 - plan.yearlyPriceEur / (plan.monthlyPriceEur * 12)) * 100)
                    : 0;

                return (
                  <tr
                    key={plan.id}
                    className="border-b border-[color:var(--color-border-soft)] last:border-b-0 hover:bg-[color:var(--color-surface-muted)]"
                    data-component-id={`CMP-Plans-Row-${plan.id}`}
                  >
                    <td className="px-3 py-3">
                      <div className="flex flex-col">
                        <span className="font-semibold text-[color:var(--color-text-strong)]">
                          {plan.name}
                        </span>
                        <code className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                          {plan.code}
                        </code>
                        <p className="mt-0.5 max-w-xs text-[11px] text-[color:var(--color-text-muted)] line-clamp-1">
                          {plan.description}
                        </p>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          'inline-flex rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider',
                          CATEGORY_TONE[plan.category] ?? 'bg-gray-100 text-gray-700',
                        )}
                      >
                        {CATEGORY_LABEL[plan.category]}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono font-semibold tabular-nums text-[color:var(--color-text-strong)]">
                      {plan.monthlyPriceEur === 0
                        ? 'Gratis'
                        : `€${plan.monthlyPriceEur.toFixed(2)} / mes`}
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-[color:var(--color-text)]">
                      {plan.yearlyPriceEur === 0 ? (
                        '—'
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span>€{plan.yearlyPriceEur.toFixed(2)} / año</span>
                          {yearlyDiscount > 0 && (
                            <span className="rounded bg-green-500/10 px-1 py-0.2 font-mono text-[9.5px] font-bold text-green-700">
                              -{yearlyDiscount}%
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col gap-0.5 font-mono text-[10px] text-[color:var(--color-text-muted)]">
                        <span>M: {plan.stripePriceIdMonthly ?? '—'}</span>
                        <span>A: {plan.stripePriceIdYearly ?? '—'}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums font-medium text-[color:var(--color-text-strong)]">
                      {plan.activeSubscribersCount.toLocaleString('es-ES')}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          'inline-flex rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]',
                          plan.isActive
                            ? 'bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)]'
                            : 'bg-[color:var(--color-text-muted)] text-white',
                        )}
                      >
                        {plan.isActive ? 'ACTIVO' : 'INACTIVO'}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditModalPlan(plan)}
                          className="rounded-md border border-[color:var(--color-border)] px-2.5 py-1 text-[11px] font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                          data-component-id={`CMP-Plans-EditBtn-${plan.id}`}
                        >
                          Editar
                        </button>
                        {canManageBilling && (
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(plan)}
                            className="rounded-md border border-[color:var(--color-border)] px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                            data-component-id={`CMP-Plans-ToggleBtn-${plan.id}`}
                          >
                            {plan.isActive ? 'Pausar' : 'Reactivar'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editModalPlan && (
        <EditPlanModal
          plan={editModalPlan}
          onClose={() => setEditModalPlan(null)}
          onSave={handleSaveEdit}
        />
      )}

      {createModalOpen && (
        <CreatePlanModal onClose={() => setCreateModalOpen(false)} onSubmit={handleCreate} />
      )}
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

function EditPlanModal({
  plan,
  onClose,
  onSave,
}: {
  plan: SubscriptionPlanCatalogItem;
  onClose: () => void;
  onSave: (updated: Partial<SubscriptionPlanCatalogItem>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    name: plan.name,
    description: plan.description,
    monthlyPriceEur: plan.monthlyPriceEur,
    yearlyPriceEur: plan.yearlyPriceEur,
    stripePriceIdMonthly: plan.stripePriceIdMonthly ?? '',
    stripePriceIdYearly: plan.stripePriceIdYearly ?? '',
    maxClients: plan.maxClients ?? '',
    featuresText: plan.features.join('\n'),
  });
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setSubmitting(true);
    try {
      await onSave({
        name: form.name.trim(),
        description: form.description.trim(),
        monthlyPriceEur: Number(form.monthlyPriceEur),
        yearlyPriceEur: Number(form.yearlyPriceEur),
        stripePriceIdMonthly: form.stripePriceIdMonthly.trim() || null,
        stripePriceIdYearly: form.stripePriceIdYearly.trim() || null,
        maxClients: form.maxClients !== '' ? Number(form.maxClients) : null,
        features: form.featuresText
          .split('\n')
          .map((f: string) => f.trim())
          .filter(Boolean),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-text)_50%,transparent)] p-4"
      role="dialog"
      aria-modal="true"
      data-component-id="CMP-Plans-EditModal"
    >
      <div className="flex w-full max-w-lg flex-col gap-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-lg)]">
        <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] pb-3">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-[15px] font-semibold text-[color:var(--color-text-strong)]">
              Editar Plan · {plan.name}
            </h3>
            <code className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
              {plan.code}
            </code>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Nombre comercial">
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>

          <Field label="Precio Mensual (€)">
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.monthlyPriceEur}
              onChange={(e) => setForm({ ...form, monthlyPriceEur: Number(e.target.value) })}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>

          <Field label="Precio Anual (€)">
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.yearlyPriceEur}
              onChange={(e) => setForm({ ...form, yearlyPriceEur: Number(e.target.value) })}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>

          <Field label="Límite Atletas / Clientes (opcional)">
            <input
              type="number"
              min="1"
              value={form.maxClients}
              onChange={(e) => setForm({ ...form, maxClients: e.target.value })}
              placeholder="Ilimitado si está vacío"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>

          <Field label="Stripe Price ID Mensual">
            <input
              type="text"
              value={form.stripePriceIdMonthly}
              onChange={(e) => setForm({ ...form, stripePriceIdMonthly: e.target.value })}
              placeholder="price_1M..."
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[11px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>

          <Field label="Stripe Price ID Anual">
            <input
              type="text"
              value={form.stripePriceIdYearly}
              onChange={(e) => setForm({ ...form, stripePriceIdYearly: e.target.value })}
              placeholder="price_1M..."
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[11px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Descripción">
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[12px] outline-none focus-visible:border-[color:var(--color-primary)] resize-none"
              />
            </Field>
          </div>

          <div className="sm:col-span-2">
            <Field label="Características incluidas (una por línea)">
              <textarea
                rows={3}
                value={form.featuresText}
                onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[11.5px] outline-none focus-visible:border-[color:var(--color-primary)] font-mono resize-none"
              />
            </Field>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[color:var(--color-border-soft)]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-surface-muted)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting || !form.name.trim()}
            className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-on-primary)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-40"
          >
            {submitting ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </div>
  );
}

function CreatePlanModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (form: {
    code: BillingPlan;
    name: string;
    description: string;
    category: SubscriptionPlanCategory;
    monthlyPriceEur: number;
    yearlyPriceEur: number;
    stripePriceIdMonthly: string | null;
    stripePriceIdYearly: string | null;
    maxClients: number | null;
    features: string[];
  }) => Promise<void>;
}) {
  const [form, setForm] = useState({
    code: 'athlete_basic' as BillingPlan,
    name: '',
    description: '',
    category: 'athlete' as SubscriptionPlanCategory,
    monthlyPriceEur: 9.99,
    yearlyPriceEur: 99.99,
    stripePriceIdMonthly: '',
    stripePriceIdYearly: '',
    maxClients: '',
    featuresText: '',
  });
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        code: form.code,
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        monthlyPriceEur: Number(form.monthlyPriceEur),
        yearlyPriceEur: Number(form.yearlyPriceEur),
        stripePriceIdMonthly: form.stripePriceIdMonthly.trim() || null,
        stripePriceIdYearly: form.stripePriceIdYearly.trim() || null,
        maxClients: form.maxClients !== '' ? Number(form.maxClients) : null,
        features: form.featuresText
          .split('\n')
          .map((f: string) => f.trim())
          .filter(Boolean),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-text)_50%,transparent)] p-4"
      role="dialog"
      aria-modal="true"
      data-component-id="CMP-Plans-CreateModal"
    >
      <div className="flex w-full max-w-lg flex-col gap-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-lg)]">
        <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] pb-3">
          <h3 className="font-[family-name:var(--font-display)] text-[15px] font-semibold text-[color:var(--color-text-strong)]">
            Añadir nuevo plan de suscripción
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Código identificador de plan">
            <select
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value as BillingPlan })}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            >
              {ALL_BILLING_PLANS.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Categoría">
            <select
              value={form.category}
              onChange={(e) =>
                setForm({
                  ...form,
                  category: e.target.value as SubscriptionPlanCategory,
                })
              }
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            >
              <option value="athlete">Deportistas</option>
              <option value="coach">Coaches</option>
              <option value="health">Salud / Fisioterapia</option>
              <option value="club">Clubes</option>
              <option value="center">Centros Deportivos</option>
            </select>
          </Field>

          <Field label="Nombre comercial">
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ej: Athlete Pro Plus"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>

          <Field label="Precio Mensual (€)">
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.monthlyPriceEur}
              onChange={(e) => setForm({ ...form, monthlyPriceEur: Number(e.target.value) })}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>

          <Field label="Precio Anual (€)">
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.yearlyPriceEur}
              onChange={(e) => setForm({ ...form, yearlyPriceEur: Number(e.target.value) })}
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>

          <Field label="Límite Atletas / Clientes (opcional)">
            <input
              type="number"
              min="1"
              value={form.maxClients}
              onChange={(e) => setForm({ ...form, maxClients: e.target.value })}
              placeholder="Ilimitado si está vacío"
              className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 font-mono text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Descripción">
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Descripción de la oferta y público objetivo..."
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[12px] outline-none focus-visible:border-[color:var(--color-primary)] resize-none"
              />
            </Field>
          </div>

          <div className="sm:col-span-2">
            <Field label="Características incluidas (una por línea)">
              <textarea
                rows={3}
                value={form.featuresText}
                onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
                placeholder="Soporte SIKU AI&#10;Gestión ilimitada de sesiones"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[11.5px] outline-none focus-visible:border-[color:var(--color-primary)] font-mono resize-none"
              />
            </Field>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[color:var(--color-border-soft)]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-surface-muted)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={submitting || !form.name.trim()}
            className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-on-primary)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-40"
          >
            {submitting ? 'Creando…' : 'Crear plan'}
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
