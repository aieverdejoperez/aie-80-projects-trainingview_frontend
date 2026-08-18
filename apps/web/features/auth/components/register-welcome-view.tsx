// figma-frame: /auth/sign-up/welcome
'use client';

// WIZARD POR FASES — Paso 2 "¿Cuál es tu enfoque?" (R002.C008). Fiel a Figma
// 16249:16825. 2026-06-10.
//
// RegisterWelcomeView — pantalla full-width (NO split-hero) de elección de
// perfil/intent: 3 cards (Deportista/Profesional/Empresa) + header de
// navegación (logo + progreso 2/2 + Saltar) + footer (Atrás · autosave ·
// Continuar). RN-A-000: solo persiste users.initial_intent, no asigna role.
//
// Copy de usuario vía useDict(REGISTER_DICTIONARIES).welcome (7 locales),
// igual que el resto de auth (exemplar sso-apple-relay-view). NO importa api/ (regla B8).

// import type { RegisterWelcomeProps } from './register-welcome-view-props';
import { ArrowLeft, ArrowRight, Building2, Check, Dumbbell, Lock, Users } from 'lucide-react';

import { REGISTER_DICTIONARIES } from '@/lib/i18n/dictionaries/register';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { BrandLockup, Button, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import type { AuthInitialIntent } from '../api/contracts';
import { buttonPrimaryClassName, buttonSecondaryClassName } from './auth-styles';

export interface RegisterWelcomeViewProps {
  selected: AuthInitialIntent;
  submitting: boolean;
  onSelect: (intent: AuthInitialIntent) => void;
  onContinue: () => void;
  onSkip: () => void;
  onBack: () => void;
}

const CARDS: ReadonlyArray<{
  intent: AuthInitialIntent;
  icon: typeof Dumbbell;
  titleKey: 'card_athlete_title' | 'card_pro_title' | 'card_business_title';
  bodyKey: 'card_athlete_body' | 'card_pro_body' | 'card_business_body';
  tagKey: 'card_athlete_tag' | 'card_pro_tag' | 'card_business_tag';
  disabled?: boolean;
}> = [
  {
    intent: 'athlete',
    icon: Dumbbell,
    titleKey: 'card_athlete_title',
    bodyKey: 'card_athlete_body',
    tagKey: 'card_athlete_tag',
  },
  {
    intent: 'pro',
    icon: Users,
    titleKey: 'card_pro_title',
    bodyKey: 'card_pro_body',
    tagKey: 'card_pro_tag',
    disabled: true,
  },
  {
    intent: 'business',
    icon: Building2,
    titleKey: 'card_business_title',
    bodyKey: 'card_business_body',
    tagKey: 'card_business_tag',
    disabled: true,
  },
];

const eyebrowClassName =
  'font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]';

export function RegisterWelcomeView(props: RegisterWelcomeViewProps) {
  const { selected, submitting, onSelect, onContinue, onSkip, onBack } = props;
  const t = useDict(REGISTER_DICTIONARIES).welcome;

  return (
    <div
      data-page-id="PAGE-R002.C008-register-welcome"
      className="flex min-h-screen flex-col bg-[var(--color-surface-muted)]"
    >
      {/* NAV HEADER — logo + progreso 2/2 + Saltar. */}
      <header
        className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-[var(--color-border-soft)] bg-[color-mix(in_oklch,var(--color-surface)_80%,transparent)] px-[var(--space-mobile-x)] backdrop-blur lg:px-[var(--space-hero-x)]"
        data-component-id="CMP-R002.C008-AUTH-WelcomeNav"
      >
        <Link
          href="/"
          aria-label={t.nav_aria_home}
          className="inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        <div className="hidden items-center gap-[var(--space-checkbox-row)] sm:flex">
          <div className="flex items-center gap-[var(--space-progress-hint)]" aria-hidden="true">
            <span className="h-1 w-8 rounded-[var(--radius-pill)] bg-[var(--color-primary)]" />
            <span className="h-1 w-8 rounded-[var(--radius-pill)] bg-[var(--color-primary)]" />
          </div>
          <Text as="span" className={eyebrowClassName}>
            {t.nav_step_label}
          </Text>
        </div>

        <button
          type="button"
          onClick={onSkip}
          disabled={submitting}
          className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-60"
          data-component-id="CMP-R002.C008-AUTH-SkipButton"
        >
          {t.skip}
        </button>
      </header>

      {/* MAIN — heading + 3 cards centradas. */}
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-[var(--space-mobile-x)] py-8">
        <div className="flex max-w-[768px] flex-col items-center gap-[var(--space-title-gap)] text-center">
          <Text as="span" className={eyebrowClassName}>
            {t.eyebrow}
          </Text>
          <h1 className="font-[family-name:var(--font-display)] text-[2.5rem] font-[number:var(--text-display-hero-weight)] leading-none tracking-tight text-[var(--color-text-strong)] sm:text-[3rem] lg:text-[4rem]">
            {t.title}
          </h1>
          <p className="max-w-[576px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
            {t.subtitle}
          </p>
        </div>

        <div
          className="flex w-full max-w-[1120px] flex-col items-stretch justify-center gap-7 lg:flex-row"
          data-component-id="CMP-R002.C008-AUTH-PathCards"
        >
          {CARDS.map((card) => {
            const Icon = card.icon;
            const active = selected === card.intent && !card.disabled;
            return (
              <button
                key={card.intent}
                type="button"
                onClick={() => !card.disabled && onSelect(card.intent)}
                aria-pressed={active}
                disabled={card.disabled}
                className={cn(
                  'group relative flex flex-1 flex-col items-center rounded-[2rem] p-10 text-center transition lg:max-w-[352px]',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                  card.disabled
                    ? 'cursor-not-allowed border-2 border-transparent bg-[var(--color-surface)] opacity-50 shadow-[var(--shadow-sm)]'
                    : active
                      ? 'border-2 border-[var(--color-primary)] bg-[var(--color-primary-soft)] shadow-[var(--shadow-md)]'
                      : 'border-2 border-transparent bg-[var(--color-surface)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)]',
                )}
                data-component-id={`CMP-R002.C008-AUTH-PathCard-${card.intent}`}
              >
                {card.disabled && (
                  <span
                    aria-hidden="true"
                    className="absolute right-[22px] top-[22px] rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] px-2.5 py-0.5 font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]"
                  >
                    {t.card_coming_soon}
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-[22px] top-[22px] flex size-[22px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]"
                  >
                    <Check className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)] text-[var(--color-text-strong)]" />
                  </span>
                )}

                <span
                  className={cn(
                    'mb-7 flex size-16 items-center justify-center rounded-[var(--radius-pill)] transition',
                    active
                      ? 'bg-[var(--color-primary)] text-[var(--color-text-strong)]'
                      : 'bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] group-hover:bg-[var(--color-primary)] group-hover:text-[var(--color-text-strong)]',
                  )}
                >
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </span>

                <span className="mb-[var(--space-title-gap)] font-[family-name:var(--font-body)] text-2xl font-semibold text-[var(--color-text-strong)]">
                  {t[card.titleKey]}
                </span>

                <span className="mb-[var(--space-form-stack)] max-w-[280px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
                  {t[card.bodyKey]}
                </span>

                <span className="mt-auto font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]">
                  {t[card.tagKey]}
                </span>
              </button>
            );
          })}
        </div>
      </main>

      {/* FOOTER — Atrás · autosave · Continuar. */}
      <footer
        className="sticky bottom-0 z-20 flex flex-col items-center gap-[var(--space-checkbox-row)] border-t border-[var(--color-border-soft)] bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-input-py)] sm:flex-row sm:justify-between lg:px-[var(--space-hero-x)]"
        data-component-id="CMP-R002.C008-AUTH-WelcomeFooter"
      >
        <Button
          type="button"
          variant="secondary"
          onClick={onBack}
          disabled={submitting}
          className={cn(buttonSecondaryClassName, 'order-2 w-full sm:order-1 sm:w-auto')}
          iconLeft={
            <ArrowLeft
              className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
              aria-hidden="true"
            />
          }
          eventId="auth.register.intent_back"
          data-component-id="CMP-R002.C008-AUTH-BackButton"
        >
          {t.back}
        </Button>

        <div className="order-1 hidden items-center gap-[var(--space-progress-hint)] sm:order-2 sm:flex">
          <Lock
            className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)] text-[var(--color-text-faint)]"
            aria-hidden="true"
          />
          <Text
            as="span"
            className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-faint)]"
          >
            {t.autosave}
          </Text>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={onContinue}
          loading={submitting}
          className={cn(buttonPrimaryClassName, 'order-1 w-full sm:order-3 sm:w-auto')}
          iconRight={
            <ArrowRight
              className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
              aria-hidden="true"
            />
          }
          eventId="auth.register.intent_continue"
          data-component-id="CMP-R002.C008-AUTH-ContinueButton"
        >
          {t.continue}
        </Button>
      </footer>
    </div>
  );
}
