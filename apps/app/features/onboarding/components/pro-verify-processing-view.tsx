'use client';
// figma-frame: R005.C005

// ProVerifyProcessingView — R005.C005 KYC en proceso. Ring oscuro + título +
// split (timeline de 4 pasos · panel "mientras esperas") + pill ETA + CTA propia
// "Continuar configurando" (sin BottomBar). Visual puro: tokens + primitivas,
// copy del diccionario i18n (pro.verify_processing). NO api/ (B8).

import { LAURENT_PENDING_DICTIONARIES } from '@/lib/i18n/dictionaries/laurent-pending';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { Button, Spinner } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import {
  ArrowRight,
  Check,
  Clock,
  CreditCard,
  LayoutDashboard,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';

import type { ProVerifyProcessingViewProps } from './pro-verify-processing-view-props';
import { ProWizardShell } from './pro-wizard-shell';

export type { ProVerifyProcessingViewProps } from './pro-verify-processing-view-props';

const MEANWHILE_ICONS = [CreditCard, LayoutDashboard, UserPlus] as const;

export function ProVerifyProcessingView(props: ProVerifyProcessingViewProps) {
  const { activeTimelineStep, estimatedHours, onSkip, onContinue } = props;
  const t = useDict(ONBOARDING_DICTIONARIES).pro.verify_processing;
  const tp = useDict(LAURENT_PENDING_DICTIONARIES);

  return (
    <ProWizardShell
      pageId="PAGE-R005.C005-onboarding-pro-verify-processing"
      figmaFrame="R005.C005"
      progressStep={5}
      onSkip={onSkip}
      hideFooter
      contentClassName="flex flex-col items-center gap-[18px] max-w-[960px]"
    >
      <span
        className="flex size-20 items-center justify-center rounded-full bg-[var(--color-text-strong)] text-[var(--color-primary)]"
        aria-hidden="true"
      >
        <ShieldCheck size={31} />
      </span>

      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-[2rem] font-[number:var(--text-display-hero-weight)] leading-[1.14] text-[var(--color-text-strong)]">
          {t.title}
        </h1>
        <p className="text-base text-[var(--color-text-muted)]">{t.subtitle}</p>
      </div>

      <div className="flex w-full flex-col items-stretch gap-5 lg:flex-row">
        {/* Timeline */}
        <ol className="flex flex-1 flex-col rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] px-7 py-6 shadow-[var(--shadow-md)]">
          {t.timeline.map((item, i) => {
            const done = i < activeTimelineStep;
            const active = i === activeTimelineStep;
            const isLast = i === t.timeline.length - 1;
            return (
              <li key={item.title} className="flex items-start gap-3.5">
                <div className="flex flex-col items-center">
                  <span
                    className={cn(
                      'flex size-[30px] shrink-0 items-center justify-center rounded-full text-[12px] font-[number:var(--text-title-h1-weight)]',
                      done && 'bg-[var(--color-primary)] text-[var(--color-on-primary)]',
                      active && 'bg-[var(--color-surface)] text-[var(--color-text-muted)]',
                      !done &&
                        !active &&
                        'border-[1.5px] border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]',
                    )}
                    aria-hidden="true"
                  >
                    {done ? (
                      <Check size={13} strokeWidth={3} />
                    ) : active ? (
                      <Spinner size="sm" aria-label={tp.pro_processing} />
                    ) : (
                      i + 1
                    )}
                  </span>
                  {!isLast && (
                    <span
                      className={cn(
                        'h-[34px] w-0.5',
                        done ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]',
                      )}
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className={cn('flex flex-col gap-0.5 pt-1', isLast ? 'pb-0' : 'pb-1.5')}>
                  <p
                    className={cn(
                      'text-[15px] font-semibold',
                      done || active
                        ? 'text-[var(--color-text-strong)]'
                        : 'text-[var(--color-text-muted)]',
                    )}
                  >
                    {item.title}
                  </p>
                  <p className="text-[13px] text-[var(--color-text-muted)]">{item.body}</p>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Mientras esperas */}
        <div className="flex flex-col gap-3.5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 lg:w-[360px]">
          <p className="font-[family-name:var(--font-display)] text-[15px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]">
            {t.meanwhile_title}
          </p>
          {t.meanwhile.map((label, i) => {
            const Icon = MEANWHILE_ICONS[i] ?? CreditCard;
            return (
              <div key={label} className="flex items-center gap-3">
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] text-[var(--color-text-strong)]"
                  aria-hidden="true"
                >
                  <Icon size={18} />
                </span>
                <p className="text-sm text-[var(--color-text-strong)]">{label}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* ETA pill */}
      <div className="flex items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] py-2 pl-3.5 pr-4">
        <Clock size={15} className="text-[var(--color-text-strong)]" aria-hidden="true" />
        <span className="text-[13px] font-semibold text-[var(--color-text-strong)]">
          {t.eta.replace('{hours}', String(estimatedHours))}
        </span>
      </div>

      <p className="text-center text-sm text-[var(--color-text-muted)]">{t.hint}</p>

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
