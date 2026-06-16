'use client';
// figma-frame: R005.C006

// ProVerifiedView — R005.C006 KYC verificado. Título + tarjeta oscura de
// certificado (sello lima + nombre + validez + id) + fila de beneficios + CTA
// "Continuar". Sin BottomBar. Visual puro: tokens + primitivas, copy del
// diccionario i18n (pro.verified). NO api/ (B8).

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { Button } from '@/shared/ui';
import { ArrowRight, BadgeCheck, CreditCard, Search, ShieldCheck } from 'lucide-react';

import type { ProVerifiedViewProps } from './pro-verified-view-props';
import { ProWizardShell } from './pro-wizard-shell';

export type { ProVerifiedViewProps } from './pro-verified-view-props';

const BENEFIT_ICONS = [CreditCard, Search, BadgeCheck] as const;

export function ProVerifiedView(props: ProVerifiedViewProps) {
  const { coachName, coachSubtitle, verifiedAt, validUntil, certificateId, onSkip, onContinue } =
    props;
  const t = useDict(ONBOARDING_DICTIONARIES).pro.verified;

  const validityLine = t.certificate_valid
    .replace('{verified}', verifiedAt ?? '—')
    .replace('{valid}', validUntil ?? '—');
  const certIdLine = t.certificate_id.replace('{id}', certificateId ?? '—');

  return (
    <ProWizardShell
      pageId="PAGE-R005.C006-onboarding-pro-verified"
      figmaFrame="R005.C006"
      progressStep={5}
      onSkip={onSkip}
      hideFooter
      contentClassName="flex flex-col items-center gap-[18px] max-w-[640px]"
    >
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-[34px] font-[number:var(--text-display-hero-weight)] leading-[1.12] text-[var(--color-text-strong)]">
          {t.title}
        </h1>
        <p className="text-base text-[var(--color-text-muted)]">{t.subtitle}</p>
      </div>

      {/* Certificado oscuro */}
      <div className="flex w-full flex-col items-center gap-3.5 rounded-[var(--radius-xl)] bg-[var(--color-text-strong)] px-9 pb-7 pt-[30px] shadow-[var(--shadow-lg)]">
        <span
          className="flex size-[72px] items-center justify-center rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)]"
          aria-hidden="true"
        >
          <ShieldCheck size={28} />
        </span>
        <p className="text-[12px] font-bold uppercase tracking-[0.6px] text-[var(--color-primary)]">
          {t.seal_badge}
        </p>
        <p className="font-[family-name:var(--font-display)] text-[26px] font-[number:var(--text-display-hero-weight)] text-[var(--color-surface)]">
          {coachName}
        </p>
        <p className="text-sm text-[var(--color-text-faint)]">{coachSubtitle}</p>
        <div className="h-px w-full bg-[var(--color-text-muted)]/35" />
        <p className="text-[12.5px] text-[var(--color-text-faint)]">{validityLine}</p>
        <span className="rounded-[var(--radius-sm)] bg-[var(--color-surface)]/10 px-3 py-1.5 text-[12px] font-semibold text-[var(--color-text-faint)]">
          {certIdLine}
        </span>
      </div>

      {/* Beneficios */}
      <div className="flex w-full flex-col gap-2.5">
        <p className="text-[13px] font-semibold text-[var(--color-text-strong)]">
          {t.benefits_title}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {t.benefits.map((label, i) => {
            const Icon = BENEFIT_ICONS[i] ?? CreditCard;
            return (
              <div
                key={label}
                className="flex items-center gap-2.5 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-3"
              >
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-strong)]"
                  aria-hidden="true"
                >
                  <Icon size={15} />
                </span>
                <span className="text-[13px] font-semibold text-[var(--color-text-strong)]">
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <Button
        type="button"
        variant="primary"
        onClick={onContinue}
        eventId="onboarding.pro.next"
        className="rounded-[var(--radius-pill)]"
        iconLeft={<ArrowRight size={16} aria-hidden="true" />}
      >
        {t.cta}
      </Button>
    </ProWizardShell>
  );
}
