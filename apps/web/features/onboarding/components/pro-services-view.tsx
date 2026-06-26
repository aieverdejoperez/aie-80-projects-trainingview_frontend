'use client';
// figma-frame: R005.C007

// ProServicesView — R005.C007 Servicios y precios. Split: izquierda banner Stripe
// Connect + lista de servicios (precio + activo + editar) + añadir servicio;
// derecha tarjeta de desglose de payout (ejemplo). Visual puro: tokens +
// primitivas, copy del diccionario i18n (pro.services). NO api/ (B8).

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { Alert, Button, Input } from '@/shared/ui';
import { CreditCard, Plus, Trash2 } from 'lucide-react';

import type { ProServicesViewProps } from './pro-services-view-props';
import { ProWizardShell } from './pro-wizard-shell';

export type { ProServicesViewProps } from './pro-services-view-props';

function euros(cents: number): string {
  return `${(cents / 100).toLocaleString('es-ES', { minimumFractionDigits: 0 })} €`;
}

export function ProServicesView(props: ProServicesViewProps) {
  const {
    stripeConnected,
    services,
    draftName,
    draftPrice,
    saving,
    errorMessage,
    onDraftNameChange,
    onDraftPriceChange,
    onAddService,
    onRemoveService,
    onBack,
    onSkip,
    onNext,
  } = props;

  const t = useDict(ONBOARDING_DICTIONARIES).pro.services;

  // Desglose de ejemplo (plan mensual, 120 €). Pure presentational math.
  const example = services[0]?.priceCents ?? 12000;
  const stripeFee = Math.round(example * 0.015) + 25;
  const tvFee = Math.round(example * 0.05);
  const net = example - stripeFee - tvFee;

  return (
    <ProWizardShell
      pageId="PAGE-R005.C007-onboarding-pro-services"
      figmaFrame="R005.C007"
      progressStep={6}
      onBack={onBack}
      onSkip={onSkip}
      onNext={onNext}
      saving={saving}
      contentClassName="max-w-[1080px]"
    >
      <header className="mb-6 flex flex-col items-center gap-1.5 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-[number:var(--text-display-hero-weight)] leading-[1.14] text-[var(--color-text-strong)]">
          {t.title}
        </h1>
        <p className="text-[15px] text-[var(--color-text-muted)]">{t.subtitle}</p>
      </header>

      {errorMessage && (
        <Alert tone="danger" className="mb-4">
          {errorMessage}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-[1fr_360px]">
        {/* LEFT — Stripe + servicios */}
        <section className="flex flex-col gap-3">
          {/* Stripe Connect banner */}
          <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] py-3.5 pl-4 pr-4">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[var(--color-text-strong)]"
              aria-hidden="true"
            >
              <CreditCard size={18} />
            </span>
            <div className="flex flex-1 flex-col gap-0.5">
              <p className="font-[family-name:var(--font-display)] text-[14.5px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                {t.stripe_connected_title}
              </p>
              <p className="text-[12.5px] text-[var(--color-text-muted)]">
                {t.stripe_connected_body}
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              eventId="onboarding.pro.next"
              className="rounded-[var(--radius-pill)]"
              disabled={!stripeConnected}
            >
              {t.stripe_manage}
            </Button>
          </div>

          <p className="mt-1 text-[11.5px] font-semibold uppercase tracking-[0.46px] text-[var(--color-text-muted)]">
            {t.services_eyebrow}
          </p>

          {services.map((service, i) => (
            <div
              key={`${service.name}-${i}`}
              className="flex items-center gap-3.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] py-3.5 pl-[18px] pr-4"
            >
              <div className="flex flex-1 flex-col gap-0.5">
                <p className="font-[family-name:var(--font-display)] text-[15px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                  {service.name}
                </p>
                {service.description && (
                  <p className="text-[12.5px] text-[var(--color-text-muted)]">
                    {service.description}
                  </p>
                )}
              </div>
              <p className="font-[family-name:var(--font-display)] text-[18px] font-[number:var(--text-display-hero-weight)] text-[var(--color-text-strong)]">
                {euros(service.priceCents)}
              </p>
              {service.active && (
                <span className="flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--color-text-strong)]">
                  <span
                    className="size-[7px] rounded-full bg-[var(--color-primary)]"
                    aria-hidden="true"
                  />
                  {t.service_active}
                </span>
              )}
              <button
                type="button"
                onClick={() => onRemoveService(i)}
                aria-label={`Eliminar ${service.name}`}
                className="flex size-[34px] items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] transition hover:text-[var(--color-danger)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </div>
          ))}

          {/* Añadir servicio */}
          <div className="flex flex-col gap-2.5 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3.5">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={draftName}
                onChange={(e) => onDraftNameChange(e.target.value)}
                placeholder={t.add_service}
                className="flex-1 rounded-[var(--radius-lg)] bg-[var(--color-surface)]"
              />
              <Input
                value={draftPrice}
                onChange={(e) => onDraftPriceChange(e.target.value)}
                placeholder="€"
                inputMode="numeric"
                className="w-full rounded-[var(--radius-lg)] bg-[var(--color-surface)] sm:w-28"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={onAddService}
                eventId="onboarding.pro.next"
                className="rounded-[var(--radius-pill)]"
                iconLeft={<Plus size={16} aria-hidden="true" />}
                disabled={!draftName.trim()}
              >
                {t.add_service}
              </Button>
            </div>
          </div>
        </section>

        {/* RIGHT — desglose payout */}
        <aside className="flex h-fit flex-col gap-3.5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-[22px] shadow-[var(--shadow-md)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.44px] text-[var(--color-text-muted)]">
            {t.payout_eyebrow}
          </p>
          <PayoutRow label={t.payout_client_pays} value={euros(example)} strong />
          <PayoutRow label={t.payout_stripe_fee} value={`−${euros(stripeFee)}`} muted />
          <PayoutRow label={t.payout_tv_fee} value={`−${euros(tvFee)}`} muted />
          <div className="h-px w-full bg-[var(--color-border-soft)]" />
          <div className="flex items-center justify-between rounded-[var(--radius-lg)] bg-[var(--color-primary-soft)] px-4 py-3.5">
            <div className="flex flex-col gap-px">
              <p className="font-[family-name:var(--font-display)] text-sm font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
                {t.payout_net_title}
              </p>
              <p className="text-[12px] text-[var(--color-text-muted)]">{t.payout_net_pct}</p>
            </div>
            <p className="font-[family-name:var(--font-display)] text-[22px] font-[number:var(--text-display-hero-weight)] text-[var(--color-text-strong)]">
              {euros(net)}
            </p>
          </div>
        </aside>
      </div>
    </ProWizardShell>
  );
}

function PayoutRow({
  label,
  value,
  strong,
  muted,
}: {
  label: string;
  value: string;
  strong?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[13.5px] text-[var(--color-text-muted)]">{label}</span>
      <span
        className={
          muted
            ? 'font-[family-name:var(--font-display)] text-sm font-bold text-[var(--color-text-muted)]'
            : strong
              ? 'font-[family-name:var(--font-display)] text-sm font-bold text-[var(--color-text-strong)]'
              : 'text-sm text-[var(--color-text-strong)]'
        }
      >
        {value}
      </span>
    </div>
  );
}
