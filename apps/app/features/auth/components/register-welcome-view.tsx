'use client';

// WIZARD POR FASES — Paso 2 "¿Cuál es tu enfoque?" (R002.C008). Fiel a Figma
// 16249:16825. 2026-06-10.
//
// RegisterWelcomeView — pantalla full-width (NO split-hero) de elección de
// perfil/intent: 3 cards (Deportista/Profesional/Empresa) + header de
// navegación (logo + progreso 2/2 + Saltar) + footer (Atrás · autosave ·
// Continuar). RN-A-000: solo persiste users.initial_intent, no asigna role.
//
// Copy ES hardcodeada (exemplar two-fa-view). NO importa api/ (regla B8).

import { ArrowLeft, ArrowRight, Building2, Check, Dumbbell, Lock, Users } from 'lucide-react';

import { Link } from '@/lib/i18n/link';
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
  title: string;
  body: string;
  tag: string;
}> = [
  {
    intent: 'athlete',
    icon: Dumbbell,
    title: 'Deportista',
    body: 'Optimiza tu rendimiento personal con seguimiento biomecánico y métricas de potencia avanzada.',
    tag: 'Personal · Pro · Elite',
  },
  {
    intent: 'pro',
    icon: Users,
    title: 'Profesional',
    body: 'Entrena y gestiona a tus atletas con planes, análisis y seguimiento profesional.',
    tag: 'Coach · Entrenador · Fisio',
  },
  {
    intent: 'business',
    icon: Building2,
    title: 'Empresa',
    body: 'Soluciones integrales para equipos. Dashboard de gestión grupal y análisis de salud organizacional.',
    tag: 'Club · Gimnasio · Federación',
  },
];

const eyebrowClassName =
  'font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]';

export function RegisterWelcomeView(props: RegisterWelcomeViewProps) {
  const { selected, submitting, onSelect, onContinue, onSkip, onBack } = props;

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
          aria-label="TrainingView, ir a inicio"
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
            Paso 2 de 2
          </Text>
        </div>

        <button
          type="button"
          onClick={onSkip}
          disabled={submitting}
          className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-60"
          data-component-id="CMP-R002.C008-AUTH-SkipButton"
        >
          Saltar por ahora
        </button>
      </header>

      {/* MAIN — heading + 3 cards centradas. */}
      <main className="flex flex-1 flex-col items-center justify-center px-[var(--space-mobile-x)] py-[var(--space-hero-y)]">
        <div className="mb-[var(--space-hero-y)] flex max-w-[768px] flex-col items-center gap-[var(--space-title-gap)] text-center">
          <Text as="span" className={eyebrowClassName}>
            Paso 2 de 2 • Perfil
          </Text>
          <h1 className="font-[family-name:var(--font-display)] text-[2.5rem] font-[number:var(--text-display-hero-weight)] leading-[1.05] tracking-[-0.02em] text-[var(--color-text-strong)] sm:text-[3rem] lg:text-[4rem]">
            ¿Cuál es tu enfoque?
          </h1>
          <p className="max-w-[576px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
            Selecciona el perfil que mejor describa tus necesidades actuales para que podamos
            configurar tu dashboard.
          </p>
        </div>

        <div
          className="flex w-full max-w-[1120px] flex-col items-stretch justify-center gap-7 lg:flex-row"
          data-component-id="CMP-R002.C008-AUTH-PathCards"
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
                  'group relative flex flex-1 flex-col items-center rounded-[2rem] p-10 text-center transition lg:max-w-[352px]',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                  active
                    ? 'border-2 border-[var(--color-primary)] bg-[var(--color-primary-soft)] shadow-[var(--shadow-md)]'
                    : 'border-2 border-transparent bg-[var(--color-surface)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)]',
                )}
                data-component-id={`CMP-R002.C008-AUTH-PathCard-${card.intent}`}
              >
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
                  {card.title}
                </span>

                <span className="mb-[var(--space-form-stack)] max-w-[280px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
                  {card.body}
                </span>

                <span className="mt-auto font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]">
                  {card.tag}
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
          Atrás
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
            Guardado automático · Cifrado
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
          Continuar
        </Button>
      </footer>
    </div>
  );
}
