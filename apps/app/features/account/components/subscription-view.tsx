'use client';

// figma-frame: /settings/subscription
// subscription-view.tsx — visual PURO de settings/subscription. Recibe
// SubscriptionViewProps; NO importa runtime de api/ (B8, solo type-only). v0
// estructura-antes-de-mockup: el rol de diseño refina contra el contrato.

import { SettingsSectionHeader } from '@/components/settings/settings-shell';
import { Button, Card, CardBody, Pill, Spinner, Text } from '@/shared/ui';
import type { Invoice, Subscription } from '../api/contracts/subscription.contract';
import type { SubscriptionViewProps } from './subscription-view-props';

const PLAN_LABEL: Record<Subscription['plan'], string> = {
  free: 'Gratis',
  athlete_basic: 'Atleta Basic',
  athlete_premium: 'Atleta Premium',
  coach_basic: 'Coach Basic',
  coach_pro: 'Coach Pro',
  coach_elite: 'Coach Elite',
  health_pro: 'Health Pro',
  club_basic: 'Club Basic',
  club_premium: 'Club Premium',
  club_elite: 'Club Elite',
  center_basic: 'Center Basic',
  center_premium: 'Center Premium',
};

const STATUS: Record<
  Subscription['status'],
  { label: string; tone: 'success' | 'neutral' | 'danger' }
> = {
  active: { label: 'Activa', tone: 'success' },
  trialing: { label: 'Prueba', tone: 'neutral' },
  past_due: { label: 'Pago pendiente', tone: 'danger' },
  canceled: { label: 'Cancelada', tone: 'danger' },
  paused: { label: 'Pausada', tone: 'neutral' },
};

const INVOICE_STATUS: Record<Invoice['status'], string> = {
  paid: 'Pagada',
  pending: 'Pendiente',
  failed: 'Fallida',
  refunded: 'Reembolsada',
};

function formatMoney(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function SubscriptionView({
  subscription,
  invoices,
  loading,
  error,
  managing,
  onManage,
}: SubscriptionViewProps) {
  return (
    <div
      data-page-id="PAGE-R051-Subscription"
      data-figma-frame="R051"
      className="flex flex-col gap-6"
    >
      <SettingsSectionHeader
        title="Suscripción"
        frameId="R051"
        description="Tu plan actual, método de pago y el historial de facturas."
        actions={
          <Button
            eventId="settings.subscription.manage"
            size="sm"
            loading={managing}
            disabled={loading || error}
            onClick={onManage}
          >
            Gestionar
          </Button>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Spinner size="lg" aria-label="Cargando suscripción" />
        </div>
      ) : error || !subscription ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudo cargar tu suscripción. Reintenta en unos segundos.
        </div>
      ) : (
        <>
          {/* Plan actual */}
          <Card>
            <CardBody className="flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Text as="span" size="lg" weight="semibold" tone="strong">
                      {PLAN_LABEL[subscription.plan]}
                    </Text>
                    <Pill tone={STATUS[subscription.status].tone} variant="outline">
                      {STATUS[subscription.status].label}
                    </Pill>
                  </div>
                  <Text as="span" size="sm" tone="muted" className="mt-1 block">
                    {formatMoney(subscription.amount_cents, subscription.currency)} · renovación{' '}
                    {formatDate(subscription.current_period_end)}
                  </Text>
                </div>
                {subscription.payment_method_last4 ? (
                  <Text as="span" size="sm" tone="muted">
                    {subscription.payment_method_brand ?? 'Tarjeta'} ····{' '}
                    {subscription.payment_method_last4}
                  </Text>
                ) : null}
              </div>
              {subscription.cancel_at_period_end ? (
                <Text as="p" size="xs" tone="danger">
                  Tu suscripción se cancelará al final del periodo actual.
                </Text>
              ) : null}
            </CardBody>
          </Card>

          {/* Facturas */}
          <section className="flex flex-col gap-3">
            <Text as="h2" size="sm" weight="semibold" tone="strong">
              Facturas
            </Text>
            {invoices.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-8 text-center text-sm text-[color:var(--color-text-muted)]">
                Todavía no tienes facturas.
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[color:var(--color-border)]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]">
                      {['Número', 'Fecha', 'Importe', 'Estado'].map((h) => (
                        <th key={h} className="px-4 py-3">
                          <Text
                            as="span"
                            size="xs"
                            weight="semibold"
                            tone="faint"
                            className="uppercase tracking-widest"
                          >
                            {h}
                          </Text>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((invoice) => (
                      <tr
                        key={invoice.id}
                        className="border-b border-[color:var(--color-border-soft)] last:border-b-0"
                      >
                        <td className="px-4 py-3">
                          <Text as="span" size="sm" weight="medium" tone="strong">
                            {invoice.number}
                          </Text>
                        </td>
                        <td className="px-4 py-3">
                          <Text as="span" size="sm" tone="muted">
                            {formatDate(invoice.issued_at)}
                          </Text>
                        </td>
                        <td className="px-4 py-3">
                          <Text as="span" size="sm" tone="base">
                            {formatMoney(invoice.amount_cents, invoice.currency)}
                          </Text>
                        </td>
                        <td className="px-4 py-3">
                          <Pill
                            tone={invoice.status === 'paid' ? 'success' : 'neutral'}
                            variant="ghost"
                          >
                            {INVOICE_STATUS[invoice.status]}
                          </Pill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
