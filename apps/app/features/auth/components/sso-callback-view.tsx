'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Centered card, NO split-hero.
// Razon: callback SSO es transitorio (verifica → redirect) y un hero side
// distrae durante los ~200ms visibles. Mantenemos solo cards centradas
// tokenizadas v2 para coherencia visual.
//
// SsoCallbackView — visual puro del callback SSO en /login/sso.
//
// Renderiza 3 fases: verifying, no_account, error. La fase logged_in_redirect
// reusa el spinner de verifying mientras el container hace router.push.
//
// NO importa `api/` (regla B8). NO usa providers — todo viene en props.
//
// Parte de TV-174 (split inicial) + branding v2 (2026-06-02).

import { Link } from '@/lib/i18n/link';
import { ArrowRight, Check, Loader2, ShieldAlert, UserPlus, Zap } from 'lucide-react';

import { AccentLine, BrandLockup, Pill, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

export type SsoProvider = 'google' | 'apple' | 'microsoft' | 'facebook';

export interface SsoCallbackProviderProfile {
  provider: SsoProvider;
  email: string;
}

export type SsoCallbackPhase =
  | { kind: 'verifying' }
  | { kind: 'logged_in_redirect' }
  | { kind: 'no_account'; profile: SsoCallbackProviderProfile; registerHref: string }
  | { kind: 'error'; reasonText: string };

export interface SsoCallbackTexts {
  verifyingTitle: string;
  verifyingSubtitle: string;
  verifyingStatus: string;
  noAccountTitle: string;
  noAccountBody: string;
  noAccountEmailLabel: string;
  noAccountCreateCta: string;
  noAccountBack: string;
  errorTitle: string;
  backToLogin: string;
}

export interface SsoCallbackViewProps {
  phase: SsoCallbackPhase;
  providerName: string;
  texts: SsoCallbackTexts;
}

const headingClassName =
  'font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]';

const bodyClassName =
  'font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]';

const buttonPrimaryClassName = [
  'inline-flex items-center justify-center gap-2',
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
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
].join(' ');

const cardWrapperClassName =
  'flex min-h-screen flex-col items-center justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)]';

export function SsoCallbackView({ phase, providerName, texts }: SsoCallbackViewProps) {
  if (phase.kind === 'verifying' || phase.kind === 'logged_in_redirect') {
    // Split-hero branding v2 — fiel a Figma 9397:82 (Google · Callback cargando).
    // Panel izq: logo + pill VALIDANDO + "CASI / DENTRO / YA." + accent + caption.
    // Panel der: titular + subtítulo + estado con spinner + barra de progreso + callout.
    return (
      <div
        data-page-id="PAGE-R002.C010-sso-verify"
        className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:grid-cols-2 lg:bg-transparent"
      >
        {/* HERO — panel izq de marca (sin foto, fondo inset como en Figma) */}
        <aside
          className="relative z-10 flex flex-col gap-[var(--space-hero-stack)] overflow-hidden bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--color-surface-inset)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
          data-component-id="CMP-AUTH-v2-Hero"
        >
          <Link
            href="/"
            aria-label="TrainingView, ir a inicio"
            className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
          >
            <BrandLockup />
          </Link>

          {/* Bloque central pill + titular + accent — solo desktop (como login). */}
          <div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">
            <Pill variant="solid" tone="primary" className="self-start">
              Validando
            </Pill>
            <p className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] uppercase italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
              <span className="block">Casi</span>
              <span className="block">dentro</span>
              <span className="block text-[color:var(--color-primary)]">ya.</span>
            </p>
            <AccentLine orientation="horizontal" size="md" />
          </div>

          {/* Caption inferior con icono rayo — solo desktop. */}
          <div className="relative z-10 hidden items-center gap-[var(--space-checkbox-row)] lg:flex">
            <Zap
              aria-hidden="true"
              className="h-[var(--size-icon-md)] w-[var(--size-icon-md)] text-[var(--color-text-faint)]"
              fill="currentColor"
            />
            <Text
              as="span"
              className="font-[family-name:var(--text-caption-wide-font)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase leading-[var(--text-caption-wide-line-height)] tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
            >
              Optimización de alto rendimiento
            </Text>
          </div>
        </aside>

        {/* CONTENIDO — panel der: validación en curso */}
        <section
          className="relative z-10 flex flex-1 flex-col bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:bg-[var(--color-surface)] lg:p-[var(--space-hero-right)]"
          data-component-id="CMP-R002.C010-AUTH-SsoVerifyCard"
        >
          <div className="flex flex-1 flex-col items-center justify-center">
            <div className="flex w-full flex-col items-center gap-[var(--space-form-stack)] text-center lg:max-w-[var(--space-form-column-width)]">
              <div className="flex flex-col gap-[var(--space-title-gap)]">
                <h1 className={headingClassName}>{texts.verifyingTitle}</h1>
                <p className={bodyClassName}>
                  {interpolateProvider(texts.verifyingSubtitle, providerName)}
                </p>
              </div>

              {/* Estado con spinner */}
              <div className="flex items-center gap-[var(--space-checkbox-row)]">
                <Loader2
                  className="h-[var(--size-icon-md)] w-[var(--size-icon-md)] animate-spin text-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
                <span className="font-[family-name:var(--font-body)] text-[length:var(--text-input-value-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-text-strong)]">
                  {interpolateProvider(texts.verifyingStatus, providerName)}
                </span>
              </div>

              {/* Barra de progreso lima (~80%) */}
              <div
                className="h-2 w-full overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)]"
                role="progressbar"
                aria-label={interpolateProvider(texts.verifyingStatus, providerName)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={80}
              >
                <div className="h-full w-4/5 rounded-[var(--radius-pill)] bg-[var(--color-primary)]" />
              </div>

              {/* Callout lima: tranquiliza durante el redirect */}
              <div className="flex w-full items-center gap-[var(--space-checkbox-row)] rounded-[var(--radius-lg)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-[var(--space-input-px)] py-[var(--space-input-py)] text-left">
                <Check
                  className="h-[var(--size-icon-md)] w-[var(--size-icon-md)] shrink-0 text-[var(--color-text-strong)]"
                  strokeWidth={3}
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-text-strong)]">
                    Esto tarda un segundo
                  </span>
                  <span className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-muted)]">
                    Te llevamos a tu panel automáticamente
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer: nota de seguridad + enlaces legales */}
          <div className="mt-[var(--space-form-stack)] flex flex-col items-center justify-between gap-[var(--space-progress-hint)] sm:flex-row">
            <Text
              as="span"
              className="font-[family-name:var(--font-body)] text-[length:var(--text-caption-wide-size)] text-[var(--color-text-faint)]"
            >
              OAuth 2.0 · cifrado TLS
            </Text>
            <Text
              as="span"
              className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
            >
              Privacidad · Términos · Soporte
            </Text>
          </div>
        </section>
      </div>
    );
  }

  if (phase.kind === 'no_account') {
    const { profile, registerHref } = phase;
    return (
      <div className={cardWrapperClassName} data-page-id="PAGE-R002.C010-sso-noaccount">
        <div
          className="flex w-full max-w-md flex-col gap-[var(--space-form-stack)]"
          data-component-id="CMP-R002.C010-AUTH-SsoNoAccountCard"
        >
          <div className="flex flex-col items-center gap-[var(--space-title-gap)] text-center">
            <BrandHomeLink />
            <span
              className="flex h-14 w-14 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)]"
              aria-hidden="true"
            >
              <UserPlus size={24} className="text-[var(--color-text-strong)]" aria-hidden="true" />
            </span>
            <h1 className={headingClassName}>{texts.noAccountTitle}</h1>
            <p className={bodyClassName}>
              {interpolateProvider(texts.noAccountBody, providerName)}
            </p>
          </div>

          <div
            className="flex items-center gap-[var(--space-checkbox-row)] rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] px-[var(--space-input-px)] py-[var(--space-input-py)]"
            data-component-id="CMP-R002.C010-AUTH-ProviderChip"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-surface)]"
              aria-hidden="true"
            >
              <ProviderIcon provider={profile.provider} />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]">
                {interpolateProvider(texts.noAccountEmailLabel, providerName)}
              </span>
              <span className="truncate font-[family-name:var(--font-body)] text-[length:var(--text-input-value-size)] font-semibold text-[var(--color-text-strong)]">
                {profile.email}
              </span>
            </div>
          </div>

          <Link
            href={registerHref}
            className={cn('w-full', buttonPrimaryClassName)}
            data-component-id="CMP-R002.C010-AUTH-CreateAccountCTA"
          >
            {interpolateProvider(texts.noAccountCreateCta, providerName)}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>

          <Link
            href={ROUTES.auth.login()}
            className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)] underline-offset-4 hover:text-[var(--color-text-strong)] hover:underline"
            data-component-id="CMP-R002.C010-AUTH-NoAccountBackLink"
          >
            {texts.noAccountBack}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={cardWrapperClassName} data-page-id="PAGE-R002.C010-sso-error">
      <div
        className="flex w-full max-w-md flex-col items-center gap-[var(--space-form-stack)] text-center"
        data-component-id="CMP-R002.C010-AUTH-SsoErrorCard"
      >
        <BrandHomeLink />
        <span
          className="flex h-14 w-14 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-danger-soft)]"
          aria-hidden="true"
        >
          <ShieldAlert size={26} className="text-[var(--color-danger)]" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-[var(--space-title-gap)]">
          <h1 className={headingClassName}>{texts.errorTitle}</h1>
          <p className={bodyClassName}>{phase.reasonText}</p>
        </div>
        <Link
          href={ROUTES.auth.login()}
          className={buttonPrimaryClassName}
          data-component-id="CMP-R002.C010-AUTH-SsoErrorBackButton"
        >
          {texts.backToLogin}
        </Link>
      </div>
    </div>
  );
}

function interpolateProvider(template: string, providerName: string): string {
  return template.replace(/\{provider\}/g, providerName);
}

// Lockup canónico: isotipo + wordmark (BrandLockup) → enlaza a inicio.
// Mismo patrón que login-view; presente en las 3 cards del callback.
function BrandHomeLink() {
  return (
    <Link
      href="/"
      aria-label="TrainingView, ir a inicio"
      className="inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
    >
      <BrandLockup />
    </Link>
  );
}

function ProviderIcon({ provider }: { provider: SsoProvider }) {
  if (provider === 'google') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
          fill="#4285F4"
        />
        <path
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0012 23z"
          fill="#34A853"
        />
        <path
          d="M5.84 14.11A6.6 6.6 0 015.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A10.99 10.99 0 001 12c0 1.77.42 3.45 1.18 4.95l3.66-2.84z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
          fill="#EA4335"
        />
      </svg>
    );
  }
  if (provider === 'apple') {
    return (
      <svg width="16" height="18" viewBox="0 0 16 20" aria-hidden="true">
        <path
          d="M11.62 10.55c.03 3.14 2.75 4.19 2.78 4.2-.02.07-.43 1.48-1.42 2.93-.85 1.26-1.74 2.51-3.13 2.53-1.37.03-1.8-.81-3.37-.81-1.56 0-2.04.78-3.34.84-1.34.05-2.36-1.36-3.22-2.61C.1 14.79-1.2 9.82 1.16 6.5c1.17-1.67 3.26-2.72 5.5-2.76 1.32-.03 2.56.9 3.37.9.81 0 2.32-1.11 3.91-.95.67.03 2.55.27 3.76 2.05-.1.06-2.24 1.31-2.22 3.9zM9.1 2.35c.73-.88 1.21-2.1 1.08-3.32-1.05.04-2.32.7-3.07 1.58-.67.78-1.26 2.03-1.1 3.22 1.17.09 2.37-.59 3.1-1.48z"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (provider === 'facebook') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"
          fill="#1877F2"
        />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
      <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}
