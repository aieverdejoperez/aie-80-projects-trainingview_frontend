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
import { ArrowRight, Loader2, ShieldAlert, UserPlus } from 'lucide-react';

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

const headingV2ClassName =
  'font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]';

const bodyV2ClassName =
  'font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]';

const buttonV2PrimaryClassName = [
  'inline-flex items-center justify-center gap-2',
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
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-v2-color-primary)]',
].join(' ');

const cardWrapperClassName =
  'flex min-h-screen flex-col items-center justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)]';

export function SsoCallbackView({ phase, providerName, texts }: SsoCallbackViewProps) {
  if (phase.kind === 'verifying' || phase.kind === 'logged_in_redirect') {
    return (
      <div
        className={cardWrapperClassName}
        data-brand="v2"
        data-page-id="PAGE-R002.C010-sso-verify"
      >
        <div
          className="flex w-full max-w-md flex-col items-center gap-[var(--brand-v2-space-form-stack)] text-center"
          data-component-id="CMP-R002.C010-AUTH-SsoVerifyCard"
        >
          <span
            className="flex h-14 w-14 items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)]"
            aria-hidden="true"
          >
            <Loader2
              size={26}
              className="animate-spin text-[var(--brand-v2-color-text-primary)]"
              aria-hidden="true"
            />
          </span>
          <div className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <h1 className={headingV2ClassName}>
              {interpolateProvider(texts.verifyingTitle, providerName)}
            </h1>
            <p className={bodyV2ClassName}>{texts.verifyingSubtitle}</p>
          </div>
        </div>
      </div>
    );
  }

  if (phase.kind === 'no_account') {
    const { profile, registerHref } = phase;
    return (
      <div
        className={cardWrapperClassName}
        data-brand="v2"
        data-page-id="PAGE-R002.C010-sso-noaccount"
      >
        <div
          className="flex w-full max-w-md flex-col gap-[var(--brand-v2-space-form-stack)]"
          data-component-id="CMP-R002.C010-AUTH-SsoNoAccountCard"
        >
          <div className="flex flex-col items-center gap-[var(--brand-v2-space-title-gap)] text-center">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)]"
              aria-hidden="true"
            >
              <UserPlus
                size={24}
                className="text-[var(--brand-v2-color-text-primary)]"
                aria-hidden="true"
              />
            </span>
            <h1 className={headingV2ClassName}>{texts.noAccountTitle}</h1>
            <p className={bodyV2ClassName}>
              {interpolateProvider(texts.noAccountBody, providerName)}
            </p>
          </div>

          <div
            className="flex items-center gap-[var(--brand-v2-space-checkbox-row)] rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]"
            data-component-id="CMP-R002.C010-AUTH-ProviderChip"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-page)]"
              aria-hidden="true"
            >
              <ProviderIcon provider={profile.provider} />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
                {interpolateProvider(texts.noAccountEmailLabel, providerName)}
              </span>
              <span className="truncate font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-value-size)] font-semibold text-[var(--brand-v2-color-text-primary)]">
                {profile.email}
              </span>
            </div>
          </div>

          <Link
            href={registerHref}
            className={cn('w-full', buttonV2PrimaryClassName)}
            data-component-id="CMP-R002.C010-AUTH-CreateAccountCTA"
          >
            {interpolateProvider(texts.noAccountCreateCta, providerName)}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>

          <Link
            href={ROUTES.auth.login()}
            className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
            data-component-id="CMP-R002.C010-AUTH-NoAccountBackLink"
          >
            {texts.noAccountBack}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={cardWrapperClassName} data-brand="v2" data-page-id="PAGE-R002.C010-sso-error">
      <div
        className="flex w-full max-w-md flex-col items-center gap-[var(--brand-v2-space-form-stack)] text-center"
        data-component-id="CMP-R002.C010-AUTH-SsoErrorCard"
      >
        <span
          className="flex h-14 w-14 items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-danger-bg)]"
          aria-hidden="true"
        >
          <ShieldAlert
            size={26}
            className="text-[var(--brand-v2-color-danger)]"
            aria-hidden="true"
          />
        </span>
        <div className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
          <h1 className={headingV2ClassName}>{texts.errorTitle}</h1>
          <p className={bodyV2ClassName}>{phase.reasonText}</p>
        </div>
        <Link
          href={ROUTES.auth.login()}
          className={buttonV2PrimaryClassName}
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
