'use client';

// MIGRADO A BRANDING V2 — 2026-06-02. Responsive mobile-first.
// Consume var(--*). Mismo patron que login/register/recovery/2fa/sso/magic-link.
//
// RegisterWelcomeView — visual puro del paso 3 del wizard registro
// (personalizacion: athlete / pro / business). RN-A-000: solo persiste
// users.initial_intent, no asigna role.
//
// El view incluye su propio shell v2 (split-hero responsive). Container ya NO
// debe envolver con AuthSplitShell. NO importa `api/` (regla B8).

import { ArrowRight, Briefcase, Building2, Info, Sparkles, User } from 'lucide-react';

import { Link } from '@/lib/i18n/link';
// type-only import permitido por B8.
import { AccentLine, BrandLockup, Pill, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import type { AuthInitialIntent } from '../api/contracts';

export interface RegisterWelcomeTexts {
  title: string;
  subtitle: string;
  cardAthleteTitle: string;
  cardAthleteBody: string;
  cardProTitle: string;
  cardProBody: string;
  cardBusinessTitle: string;
  cardBusinessBody: string;
  intentExplanation: string;
  rnNote: string;
  submit: string;
  submitLoading: string;
  skip: string;
}

export interface RegisterWelcomeViewProps {
  greeting: string | null;
  selected: AuthInitialIntent;
  submitting: boolean;
  texts: RegisterWelcomeTexts;
  onSelect: (intent: AuthInitialIntent) => void;
  onContinue: () => void;
  onSkip: () => void;
}

const CARDS: ReadonlyArray<{
  intent: AuthInitialIntent;
  icon: typeof User;
  titleKey: 'cardAthleteTitle' | 'cardProTitle' | 'cardBusinessTitle';
  bodyKey: 'cardAthleteBody' | 'cardProBody' | 'cardBusinessBody';
}> = [
  { intent: 'athlete', icon: User, titleKey: 'cardAthleteTitle', bodyKey: 'cardAthleteBody' },
  { intent: 'pro', icon: Briefcase, titleKey: 'cardProTitle', bodyKey: 'cardProBody' },
  {
    intent: 'business',
    icon: Building2,
    titleKey: 'cardBusinessTitle',
    bodyKey: 'cardBusinessBody',
  },
];

const buttonPrimaryClassName = [
  'mt-1 inline-flex w-full items-center justify-center gap-2',
  'h-auto',
  'rounded-[var(--radius-pill)]',
  'bg-[var(--color-primary)]',
  'text-[var(--color-text-strong)]',
  'px-[var(--space-button-px)] py-[var(--space-button-py)]',
  'font-[family-name:var(--font-body)]',
  'font-[number:var(--text-button-label-weight)]',
  'text-[length:var(--text-button-label-size)]',
  'uppercase tracking-wide',
  'shadow-none',
  'hover:bg-[var(--color-primary)] hover:opacity-95',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

export function RegisterWelcomeView(props: RegisterWelcomeViewProps) {
  const { greeting, selected, submitting, texts, onSelect, onContinue, onSkip } = props;
  const titleSuffix = greeting ? `, ${greeting}` : '';

  return (
    <div
      data-page-id="PAGE-R002.C008-register-welcome"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--space-hero-stack)] bg-[var(--color-surface-inset)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        {/* Logo arriba, SOLO y como hijo directo del panel — markup idéntico a login. */}
        <Link
          href="/"
          aria-label="TrainingView, ir a inicio"
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        {/* Pill (encima del titular, como el "PERFORMANCE" de login) + titular + accent + lead. */}
        <div className="flex flex-col gap-[var(--space-hero-stack)]">
          <Pill variant="solid" tone="primary" className="w-fit">
            Bienvenida
          </Pill>
          <p className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block">Bienvenido</span>
            <span className="block">a tu</span>
            <span className="block">comunidad.</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] font-[number:var(--text-body-weight)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
            Personaliza tu experiencia. Podrás cambiar tu perfil más adelante desde ajustes.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:items-center lg:p-[var(--space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-form-stack)] lg:max-w-[var(--space-form-column-width)]"
          data-component-id="CMP-R002.C008-AUTH-WelcomeCard"
        >
          <div className="flex flex-col items-center gap-[var(--space-title-gap)] text-center">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-primary)]"
              aria-hidden="true"
            >
              <Sparkles size={20} className="text-[var(--color-text-strong)]" aria-hidden="true" />
            </span>
            <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
              {texts.title.replace('!', `${titleSuffix}!`)}
            </h1>
            <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
              {texts.subtitle}
            </p>
          </div>

          <div
            className="flex flex-col gap-[var(--space-checkbox-row)]"
            data-component-id="CMP-R002.C008-AUTH-PersonaCards"
          >
            {CARDS.map((card) => {
              const Icon = card.icon;
              const active = selected === card.intent;
              return (
                <button
                  key={card.intent}
                  type="button"
                  onClick={() => onSelect(card.intent)}
                  aria-pressed={active}
                  className={cn(
                    'group relative flex items-start gap-3 rounded-[var(--radius-pill)] border p-4 text-left transition',
                    'font-[family-name:var(--font-body)]',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                    active
                      ? 'border-[var(--color-primary)] bg-[var(--color-surface-muted)]'
                      : 'border-[var(--color-border-soft)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface-muted)]',
                  )}
                  data-component-id={`CMP-R002.C008-AUTH-PersonaCard-${card.intent}`}
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-pill)] transition',
                      active
                        ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                        : 'bg-[var(--color-surface-muted)] text-[var(--color-text-muted)] group-hover:bg-[var(--color-primary)] group-hover:text-[var(--color-on-primary)]',
                    )}
                  >
                    <Icon size={18} aria-hidden="true" />
                  </span>

                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="text-[length:var(--text-button-label-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-text-strong)]">
                      {texts[card.titleKey]}
                    </span>
                    <span className="text-[length:var(--text-body-hint-size)] leading-normal text-[var(--color-text-muted)]">
                      {texts[card.bodyKey]}
                    </span>
                  </span>

                  <ArrowRight
                    size={16}
                    className={cn(
                      'mt-1 shrink-0 transition',
                      active
                        ? 'translate-x-0 text-[var(--color-text-strong)] opacity-100'
                        : 'opacity-0 -translate-x-1 group-hover:translate-x-0 group-hover:opacity-60',
                    )}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {/* RN-A-000 nota */}
          <div className="flex items-start gap-[var(--space-checkbox-row)] rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] px-[var(--space-input-px)] py-[var(--space-input-py)]">
            <Info
              size={14}
              className="mt-0.5 shrink-0 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5 font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] leading-normal">
              <span className="font-semibold text-[var(--color-text-strong)]">
                {texts.intentExplanation}
              </span>
              <span className="text-[var(--color-text-muted)]">{texts.rnNote}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onContinue}
            disabled={submitting}
            className={buttonPrimaryClassName}
            data-component-id="CMP-R002.C008-AUTH-ContinueButton"
          >
            {submitting ? texts.submitLoading : texts.submit}
            {!submitting && <ArrowRight size={16} aria-hidden="true" />}
          </button>

          <Text
            as="p"
            className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)]"
          >
            <button
              type="button"
              onClick={onSkip}
              disabled={submitting}
              className="text-[var(--color-text-muted)] underline-offset-4 hover:text-[var(--color-text-strong)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed"
              data-component-id="CMP-R002.C008-AUTH-SkipButton"
            >
              {texts.skip}
            </button>
          </Text>
        </div>
      </section>
    </div>
  );
}
