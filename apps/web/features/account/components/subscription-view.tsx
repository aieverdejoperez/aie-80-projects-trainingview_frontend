'use client';

// figma-frame: /settings/subscription
// subscription-view.tsx — visual PURO de settings/subscription. Recibe
// SubscriptionViewProps; NO importa runtime de api/ (B8, solo type-only). v0
// estructura-antes-de-mockup: el rol de diseño refina contra el contrato.

import { SettingsSectionHeader } from '@/components/settings/settings-shell';
import { ACCOUNT_DICTIONARIES } from '@/lib/i18n/dictionaries/account';
import { useDict } from '@/lib/i18n/provider';
import { Button, Card, CardBody, Pill, Spinner, Text } from '@/shared/ui';
import type { Invoice, Subscription } from '../api/contracts/subscription.contract';
import type { SubscriptionViewProps } from './subscription-view-props';

function formatMoney(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency,
    }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function SubscriptionView({
  subscription,
  invoices,
  loading,
  error,
  managing,
  onManage,
}: SubscriptionViewProps) {
  const t = useDict(ACCOUNT_DICTIONARIES).subscription;

  const PLAN_LABEL: Record<Subscription['plan'], string> = {
    free: t.plan_free,
    athlete_basic: t.plan_athlete_basic,
    athlete_premium: t.plan_athlete_premium,
    coach_basic: t.plan_coach_basic,
    coach_pro: t.plan_coach_pro,
    coach_elite: t.plan_coach_elite,
    health_pro: t.plan_health_pro,
    club_basic: t.plan_club_basic,
    club_premium: t.plan_club_premium,
    club_elite: t.plan_club_elite,
    center_basic: t.plan_center_basic,
    center_premium: t.plan_center_premium,
  };

  const STATUS: Record<
    Subscription['status'],
    { label: string; tone: 'success' | 'neutral' | 'danger' }
  > = {
    active: { label: t.status_active, tone: 'success' },
    trialing: { label: t.status_trialing, tone: 'neutral' },
    past_due: { label: t.status_past_due, tone: 'danger' },
    canceled: { label: t.status_canceled, tone: 'danger' },
    paused: { label: t.status_paused, tone: 'neutral' },
  };

  const INVOICE_STATUS: Record<Invoice['status'], string> = {
    paid: t.invoice_status_paid,
    pending: t.invoice_status_pending,
    failed: t.invoice_status_failed,
    refunded: t.invoice_status_refunded,
  };

  return (
    <div
      data-page-id="PAGE-R051-Subscription"
      data-figma-frame="R051"
      className="flex flex-col gap-6"
    >
      <SettingsSectionHeader
        title={t.section_title}
        frameId="R051"
        description={t.section_description}
        actions={
          <Button
            eventId="settings.subscription.manage"
            size="sm"
            loading={managing}
            disabled={loading || error}
            onClick={onManage}
          >
            {t.manage}
          </Button>
        }
      />

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Spinner size="lg" aria-label={t.loading} />
        </div>
      ) : error || !subscription ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          {t.load_error}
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
                    {formatMoney(subscription.amount_cents, subscription.currency)} ·{' '}
                    {t.renewal_prefix} {formatDate(subscription.current_period_end)}
                  </Text>
                </div>
                {subscription.payment_method_last4 ? (
                  <Text as="span" size="sm" tone="muted">
                    {subscription.payment_method_brand ?? t.card_default} ····{' '}
                    {subscription.payment_method_last4}
                  </Text>
                ) : null}
              </div>
              {subscription.cancel_at_period_end ? (
                <Text as="p" size="xs" tone="danger">
                  {t.cancel_notice}
                </Text>
              ) : null}
            </CardBody>
          </Card>

          {/* Facturas */}
          <section className="flex flex-col gap-3">
            <Text as="h2" size="sm" weight="semibold" tone="strong">
              {t.invoices_title}
            </Text>
            {invoices.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-8 text-center text-sm text-[color:var(--color-text-muted)]">
                {t.invoices_empty}
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[color:var(--color-border)]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]">
                      {[
                        t.invoice_col_number,
                        t.invoice_col_date,
                        t.invoice_col_amount,
                        t.invoice_col_status,
                      ].map((h) => (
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
