'use client';

// MIGRADO A BRANDING V2 — 2026-06-02. Responsive mobile-first.
// Consume var(--brand-v2-*). Mismo patron que login/register/recovery/2fa/sso/magic-link.
//
// RegisterWelcomeView — visual puro del paso 3 del wizard registro
// (personalizacion: athlete / pro / business). RN-A-000: solo persiste
// users.initial_intent, no asigna role.
//
// El view incluye su propio shell v2 (split-hero responsive). Container ya NO
// debe envolver con AuthSplitShell. NO importa `api/` (regla B8).

import { ArrowRight, Briefcase, Building2, Info, Sparkles, User } from 'lucide-react';

// type-only import permitido por B8.
import { AccentLine, BrandBadge, Pill, Text } from '@/shared/ui';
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

const buttonV2PrimaryClassName = [
  'mt-1 inline-flex w-full items-center justify-center gap-2',
  'h-auto',
  'rounded-[var(--brand-v2-radius-pill)]',
  'bg-[var(--brand-v2-color-primary)]',
  'text-[var(--brand-v2-color-text-primary)]',
  'px-[var(--brand-v2-space-button-px)] py-[var(--brand-v2-space-button-py)]',
  'font-[family-name:var(--brand-v2-font-family-body)]',
  'font-[number:var(--brand-v2-text-button-label-weight)]',
  'text-[length:var(--brand-v2-text-button-label-size)]',
  'uppercase tracking-wide',
  'shadow-none',
  'hover:bg-[var(--brand-v2-color-primary)] hover:opacity-95',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

export function RegisterWelcomeView(props: RegisterWelcomeViewProps) {
  const { greeting, selected, submitting, texts, onSelect, onContinue, onSkip } = props;
  const titleSuffix = greeting ? `, ${greeting}` : '';

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R002.C008-register-welcome"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <BrandBadge tone="neutral" aria-label="TrainingView" />
          <Pill variant="solid" tone="primary">
            Bienvenida
          </Pill>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Bienvenido</span>
            <span className="block">a tu</span>
            <span className="block">comunidad.</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Personaliza tu experiencia. Podrás cambiar tu perfil más adelante desde ajustes.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R002.C008-AUTH-WelcomeCard"
        >
          <div className="flex flex-col items-center gap-[var(--brand-v2-space-title-gap)] text-center">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)]"
              aria-hidden="true"
            >
              <Sparkles
                size={20}
                className="text-[var(--brand-v2-color-text-primary)]"
                aria-hidden="true"
              />
            </span>
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              {texts.title.replace('!', `${titleSuffix}!`)}
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              {texts.subtitle}
            </p>
          </div>

          <div
            className="flex flex-col gap-[var(--brand-v2-space-checkbox-row)]"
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
                    'group relative flex items-start gap-3 rounded-[var(--brand-v2-radius-pill)] border p-4 text-left transition',
                    'font-[family-name:var(--brand-v2-font-family-body)]',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-v2-color-primary)]',
                    active
                      ? 'border-[var(--brand-v2-color-primary)] bg-[var(--brand-v2-color-surface-muted)]'
                      : 'border-[var(--brand-v2-color-border-divider)] bg-[var(--brand-v2-color-surface-page)] hover:border-[var(--brand-v2-color-primary)] hover:bg-[var(--brand-v2-color-surface-muted)]',
                  )}
                  data-component-id={`CMP-R002.C008-AUTH-PersonaCard-${card.intent}`}
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--brand-v2-radius-pill)] transition',
                      active
                        ? 'bg-[var(--brand-v2-color-primary)] text-[var(--brand-v2-color-text-primary)]'
                        : 'bg-[var(--brand-v2-color-surface-muted)] text-[var(--brand-v2-color-text-secondary)] group-hover:bg-[var(--brand-v2-color-primary)] group-hover:text-[var(--brand-v2-color-text-primary)]',
                    )}
                  >
                    <Icon size={18} aria-hidden="true" />
                  </span>

                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="text-[length:var(--brand-v2-text-button-label-size)] font-[number:var(--brand-v2-text-button-label-weight)] text-[var(--brand-v2-color-text-primary)]">
                      {texts[card.titleKey]}
                    </span>
                    <span className="text-[length:var(--brand-v2-text-body-hint-size)] leading-normal text-[var(--brand-v2-color-text-secondary)]">
                      {texts[card.bodyKey]}
                    </span>
                  </span>

                  <ArrowRight
                    size={16}
                    className={cn(
                      'mt-1 shrink-0 transition',
                      active
                        ? 'translate-x-0 text-[var(--brand-v2-color-text-primary)] opacity-100'
                        : 'opacity-0 -translate-x-1 group-hover:translate-x-0 group-hover:opacity-60',
                    )}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {/* RN-A-000 nota */}
          <div className="flex items-start gap-[var(--brand-v2-space-checkbox-row)] rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]">
            <Info
              size={14}
              className="mt-0.5 shrink-0 text-[var(--brand-v2-color-text-secondary)]"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5 font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] leading-normal">
              <span className="font-semibold text-[var(--brand-v2-color-text-primary)]">
                {texts.intentExplanation}
              </span>
              <span className="text-[var(--brand-v2-color-text-secondary)]">{texts.rnNote}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onContinue}
            disabled={submitting}
            className={buttonV2PrimaryClassName}
            data-component-id="CMP-R002.C008-AUTH-ContinueButton"
          >
            {submitting ? texts.submitLoading : texts.submit}
            {!submitting && <ArrowRight size={16} aria-hidden="true" />}
          </button>

          <Text
            as="p"
            className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]"
          >
            <button
              type="button"
              onClick={onSkip}
              disabled={submitting}
              className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-v2-color-primary)] disabled:cursor-not-allowed"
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
