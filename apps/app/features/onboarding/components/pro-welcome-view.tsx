'use client';

// figma-frame: R005.C001 - Welcome-Default (8530:2)
// ProWelcomeView — intro del onboarding de coach/profesional. Pantalla propia
// (NO usa WizardShell de R004): TopBar de rama + split body (left = saludo +
// 4 value-cards + CTA · right = showcase lima con roadmap de 8 pasos + nota KYC).
// Copy del diccionario i18n (sección pro_welcome). NO importa api/ (regla B8).

import {
  Activity,
  ArrowRight,
  Check,
  CreditCard,
  type LucideIcon,
  Sparkles,
  Users,
} from 'lucide-react';

import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { Button, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import { BranchTopBar } from './branch-topbar';
import type { ProWelcomeViewProps } from './pro-welcome-view-props';

// Iconos de las value-cards, en el mismo orden que pro_welcome.value_cards.
const VALUE_CARD_ICONS: ReadonlyArray<LucideIcon> = [Users, Sparkles, CreditCard, Activity];

export function ProWelcomeView(props: ProWelcomeViewProps) {
  const { greeting, submitting, onStart, onSkip } = props;
  const t = useDict(ONBOARDING_DICTIONARIES).pro_welcome;
  const branch = useDict(ONBOARDING_DICTIONARIES).branch_shell;
  const stepLabel = branch.step_label.replace('{current}', '1').replace('{total}', '8');
  const heading = greeting ? t.greeting_with_name.replace('{greeting}', greeting) : t.greeting;

  return (
    <div
      data-page-id="PAGE-R005.C001-onboarding-pro-welcome"
      className="flex min-h-screen flex-col bg-[var(--color-surface-muted)]"
    >
      <BranchTopBar
        stepLabel={stepLabel}
        totalSegments={8}
        activeSegment={0}
        onSkip={onSkip}
        skipDisabled={submitting}
      />

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* LEFT — saludo + value cards + CTA */}
        <section className="flex flex-1 flex-col justify-center gap-[var(--space-form-stack)] bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:py-12 lg:pl-[var(--space-hero-x)] lg:pr-[60px]">
          <div className="flex flex-col gap-[var(--space-progress-hint)]">
            <Text
              as="span"
              className="font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-semibold uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]"
            >
              {t.eyebrow}
            </Text>
            <h1 className="font-[family-name:var(--font-display)] text-[2.25rem] font-[number:var(--text-display-hero-weight)] leading-[1.04] text-[var(--color-text-strong)] lg:text-[2.875rem]">
              {heading}
            </h1>
            <p className="font-[family-name:var(--font-body)] text-[17px] leading-[1.38] text-[var(--color-text-muted)]">
              {t.subtitle}
            </p>
          </div>

          <div
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
            data-component-id="CMP-R005.C001-OBR-ValueCards"
          >
            {t.value_cards.map((card, i) => {
              const Icon = VALUE_CARD_ICONS[i] ?? Users;
              return (
                <div
                  key={card.title}
                  className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-md)]"
                >
                  <span
                    className="flex size-[46px] items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] text-[var(--color-text-strong)]"
                    aria-hidden="true"
                  >
                    <Icon className="h-[var(--size-icon-md)] w-[var(--size-icon-md)]" />
                  </span>
                  <p className="font-[family-name:var(--font-display)] text-[length:var(--text-button-label-size)] font-[number:var(--text-title-h1-weight)] leading-[1.16] text-[var(--color-text-strong)]">
                    {card.title}
                  </p>
                  <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] leading-[1.38] text-[var(--color-text-muted)]">
                    {card.body}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col items-start gap-[var(--space-oauth-row)] sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="primary"
              onClick={onStart}
              loading={submitting}
              eventId="onboarding.pro.start"
              className="h-auto rounded-[var(--radius-pill)] bg-[var(--color-primary)] px-[var(--space-button-px)] py-[var(--space-input-py)] font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-[number:var(--text-button-label-weight)] uppercase tracking-wide text-[var(--color-text-strong)] shadow-none hover:bg-[var(--color-primary)] hover:opacity-95"
              iconLeft={
                <ArrowRight
                  className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
                  aria-hidden="true"
                />
              }
              data-component-id="CMP-R005.C001-OBR-StartButton"
            >
              {t.cta_start}
            </Button>
            <button
              type="button"
              onClick={onSkip}
              disabled={submitting}
              className="font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-60"
              data-component-id="CMP-R005.C001-OBR-SkipExplore"
            >
              {t.skip_explore}
            </button>
          </div>
        </section>

        {/* RIGHT — showcase lima con roadmap (solo desktop, como el frame 1440). */}
        <aside
          className="relative hidden w-[560px] flex-col items-center justify-center gap-[18px] overflow-hidden bg-[var(--color-primary-soft)] p-14 lg:flex"
          data-component-id="CMP-R005.C001-OBR-Showcase"
        >
          {/* Elipse decorativa superior-derecha del frame. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-[130px] left-[320px] size-[420px] rounded-full bg-[var(--color-primary)] opacity-20 blur-2xl"
          />

          <Text
            as="span"
            className="relative font-[family-name:var(--font-body)] text-[length:var(--text-caption-wide-size)] font-semibold uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-strong)]"
          >
            {t.showcase_title}
          </Text>

          <ol className="relative flex w-[404px] flex-col rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)] px-[22px] py-3.5 shadow-[var(--shadow-md)]">
            {t.roadmap.map((label, i) => (
              <li
                key={label}
                className={cn(
                  'flex items-center gap-3.5 py-[11px]',
                  i > 0 && 'border-t border-[var(--color-border-soft)]',
                )}
              >
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-pill)] font-[family-name:var(--font-display)] text-[12.5px] font-[number:var(--text-title-h1-weight)] text-[var(--color-text-strong)]',
                    i === 0 ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-surface-muted)]',
                  )}
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <span
                  className={cn(
                    'font-[family-name:var(--font-body)] text-sm',
                    i === 0
                      ? 'font-semibold text-[var(--color-text-strong)]'
                      : 'text-[var(--color-text-muted)]',
                  )}
                >
                  {label}
                </span>
              </li>
            ))}
          </ol>

          <div className="relative flex items-center gap-[9px] rounded-[var(--radius-lg)] bg-[var(--color-surface)] py-[11px] pl-3.5 pr-4 shadow-[var(--shadow-md)]">
            <span
              className="flex size-[22px] items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-primary)]"
              aria-hidden="true"
            >
              <Check className="size-3 text-[var(--color-text-strong)]" />
            </span>
            <Text
              as="span"
              className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] font-semibold text-[var(--color-text-strong)]"
            >
              {t.kyc_note}
            </Text>
          </div>
        </aside>
      </div>
    </div>
  );
}
