'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Responsive mobile-first.
// Consume var(--*). Mismo patron que login/register/recovery/2fa.
//
// RegisterSsoView — visual puro del flow SSO completo /register/sso.
// Renderiza segun fase: verifying, completing (form), logged_in_redirect, error.
// El callback exchange + state machine viven en register-sso-container.tsx.
//
// NO importa `api/` (regla B8). PromoToggle es sub-componente legacy v1.

import { Link } from '@/lib/i18n/link';
import { CheckCircle2, Loader2, ShieldAlert, User } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';

import { AccentLine, Alert, BrandLockup, Button, Input, Label, Pill, Text } from '@/shared/ui';

import type { AuthSsoCallbackResponse, AuthSsoProvider } from '../api/contracts';
import { SsoAppleRelayView } from './sso-apple-relay-view';

type CallbackNeedsCompletion = Extract<AuthSsoCallbackResponse, { status: 'needs_completion' }>;

export type RegisterSsoFormValues = {
  full_name: string;
  username: string;
};

export type RegisterSsoFormApi = UseFormReturn<RegisterSsoFormValues>;

export type RegisterSsoPhase =
  | { kind: 'verifying' }
  // Apple private relay (Figma 9402:124) — paso previo al form, solo para Apple.
  | { kind: 'apple_relay'; relayEmail: string }
  | { kind: 'completing'; data: CallbackNeedsCompletion }
  | { kind: 'logged_in_redirect' }
  | { kind: 'error'; reasonText: string };

export interface RegisterSsoTexts {
  heroNavAria: string;
  heroPill: string;
  heroHeadlineA: string;
  heroHeadlineB: string;
  heroSubhead: string;
  verifyingTitle: string;
  verifyingSubtitle: string;
  completingTitle: string;
  completingSubtitle: string;
  // Progreso "Paso 1 de 2" (ya interpolado por el container).
  stepLabel: string;
  providerChipLabel: string;
  nameLabel: string;
  namePlaceholder: string;
  nameInvalid: string;
  namePrefilledHint: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  usernameInvalid: string;
  errorGenericTitle: string;
  errorTitle: string;
  backToRegister: string;
  next: string;
  // Nota T&C implícita bajo el botón.
  tcLead: string;
  tcTermsLink: string;
  tcAnd: string;
  tcPrivacyLink: string;
}

export interface RegisterSsoViewProps {
  phase: RegisterSsoPhase;
  provider: AuthSsoProvider | null;
  formApi: RegisterSsoFormApi;
  submitting: boolean;
  submitError: string | null;
  texts: RegisterSsoTexts;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  // Apple private relay (fase apple_relay) — toggle + continuar.
  relayHideEmail: boolean;
  relaySubmitting: boolean;
  onRelayToggle: (next: boolean) => void;
  onRelayContinue: () => void;
}

const inputClassName = [
  'h-[var(--size-input-height)]',
  'rounded-[var(--radius-pill)]',
  'border-0',
  'bg-[var(--color-surface-muted)]',
  'text-[var(--color-text-strong)]',
  'text-[length:var(--text-input-value-size)]',
  'font-[family-name:var(--font-body)]',
  'font-[number:var(--text-input-value-weight)]',
  'px-[var(--space-input-px)] py-[var(--space-input-py)]',
  'shadow-none',
  'pl-10',
  'focus-visible:border-[var(--color-primary)]',
  'focus-visible:ring-[var(--color-primary)]',
].join(' ');

const inputErrorClassName = 'border border-[var(--color-danger)]';

const buttonPrimaryClassName = [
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
  'inline-flex w-full items-center justify-center',
  'hover:bg-[var(--color-primary)] hover:opacity-95',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

const labelUppercaseClassName = [
  'font-[family-name:var(--font-display)]',
  'text-[length:var(--text-input-label-size)]',
  'font-[number:var(--text-input-label-weight)]',
  'uppercase tracking-wide',
  'text-[var(--color-text-strong)]',
].join(' ');

const cardWrapperClassName =
  'flex min-h-screen flex-col items-center justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)]';

const headingClassName =
  'font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]';

const bodyClassName =
  'font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]';

function providerLabel(provider: AuthSsoProvider | null): string {
  if (!provider) return '—';
  return provider === 'google' ? 'Google' : provider === 'apple' ? 'Apple' : 'Microsoft';
}

function interpolateProvider(template: string, providerName: string): string {
  return template.replace(/\{provider\}/g, providerName);
}

export function RegisterSsoView(props: RegisterSsoViewProps) {
  const {
    phase,
    provider,
    formApi,
    submitting,
    submitError,
    texts,
    onSubmit,
    relayHideEmail,
    relaySubmitting,
    onRelayToggle,
    onRelayContinue,
  } = props;

  const providerName = providerLabel(provider);

  // ─── Phase: APPLE PRIVATE RELAY (Figma 9402:124) ───
  if (phase.kind === 'apple_relay') {
    return (
      <SsoAppleRelayView
        relayEmail={phase.relayEmail}
        hideEmail={relayHideEmail}
        submitting={relaySubmitting}
        onToggle={onRelayToggle}
        onContinue={onRelayContinue}
      />
    );
  }

  // ─── Phase: VERIFYING / LOGGED_IN_REDIRECT (spinner) ───
  if (phase.kind === 'verifying' || phase.kind === 'logged_in_redirect') {
    return (
      <div className={cardWrapperClassName} data-page-id="PAGE-R002.C009-register-sso-verify">
        <div
          className="flex w-full max-w-md flex-col items-center gap-[var(--space-form-stack)] text-center"
          data-component-id="CMP-R002.C009-AUTH-SsoVerifyCard"
        >
          <span
            className="flex h-14 w-14 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-primary)]"
            aria-hidden="true"
          >
            <Loader2
              size={26}
              className="animate-spin text-[var(--color-text-strong)]"
              aria-hidden="true"
            />
          </span>
          <div className="flex flex-col gap-[var(--space-title-gap)]">
            <h1 className={headingClassName}>
              {interpolateProvider(texts.verifyingTitle, providerName)}
            </h1>
            <p className={bodyClassName}>{texts.verifyingSubtitle}</p>
          </div>
        </div>
      </div>
    );
  }

  // ─── Phase: ERROR ───
  if (phase.kind === 'error') {
    return (
      <div className={cardWrapperClassName} data-page-id="PAGE-R002.C009-register-sso-error">
        <div
          className="flex w-full max-w-md flex-col items-center gap-[var(--space-form-stack)] text-center"
          data-component-id="CMP-R002.C009-AUTH-SsoErrorCard"
        >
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
            href={ROUTES.auth.signUp()}
            className={buttonPrimaryClassName}
            data-component-id="CMP-R002.C009-AUTH-SsoErrorBackButton"
          >
            {texts.backToRegister}
          </Link>
        </div>
      </div>
    );
  }

  // ─── Phase: COMPLETING (form) — split-hero responsive shell ───
  const profile = phase.data.provider_profile;
  const {
    register,
    formState: { errors },
  } = formApi;

  return (
    <div
      data-page-id="PAGE-R002.C009-register-sso-completing"
      className="flex min-h-screen flex-col lg:grid lg:h-screen lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--space-hero-stack)] bg-[var(--color-surface-inset)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:justify-center lg:gap-0 lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        {/* Logo arriba-izquierda. En desktop se ancla absoluto al borde superior (tokens
            hero-x/hero-y) para que el BLOQUE del titular pueda centrarse en el panel
            COMPLETO y quede a la misma altura que el titular de login/sign-up. */}
        <Link
          href="/"
          aria-label={texts.heroNavAria}
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2 lg:absolute lg:left-[var(--space-hero-x)] lg:top-[var(--space-hero-y)]"
        >
          <BrandLockup />
        </Link>

        {/* Pill (encima del titular, como el "PERFORMANCE" de login) + titular + accent + subhead.
            Centrado en el panel completo (aside lg:justify-center + logo absoluto) → el
            titular queda a la misma altura vertical que login/sign-up. */}
        <div className="flex flex-col gap-[var(--space-hero-stack)]">
          <Pill variant="solid" tone="primary" className="w-fit">
            {texts.heroPill}
          </Pill>
          <p className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block">{texts.heroHeadlineA}</span>
            <span className="block">{texts.heroHeadlineB}</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] font-[number:var(--text-body-weight)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
            {texts.heroSubhead}
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:items-center lg:h-screen lg:overflow-y-auto lg:px-[var(--space-hero-right)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-form-stack)] lg:max-w-[var(--space-form-column-width)]"
          data-component-id="CMP-R002.C009-AUTH-SsoCompleteCard"
        >
          {/* PROGRESS HEADER — 2 barras + "PASO 1 DE 2" (espejo de register-view). */}
          <div className="flex flex-col gap-[var(--space-progress-hint)]">
            <div className="flex items-center gap-[var(--space-checkbox-row)]" aria-hidden="true">
              <span className="h-1 w-12 rounded-[var(--radius-pill)] bg-[var(--color-primary-deep)]" />
              <span className="h-1 w-12 rounded-[var(--radius-pill)] bg-[var(--color-border-soft)]" />
            </div>
            <Text
              as="span"
              className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]"
            >
              {texts.stepLabel}
            </Text>
          </div>

          <header className="flex flex-col gap-[var(--space-title-gap)]">
            <h1 className={headingClassName}>{texts.completingTitle}</h1>
            <p className={bodyClassName}>
              {interpolateProvider(texts.completingSubtitle, providerName)}
            </p>
          </header>

          {/* Provider chip — verified badge con email del provider (read-only) */}
          <div
            className="flex items-center gap-[var(--space-checkbox-row)] rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] px-[var(--space-input-px)] py-[var(--space-input-py)]"
            data-component-id="CMP-R002.C009-AUTH-ProviderChip"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-surface)]"
              aria-hidden="true"
            >
              <ProviderIcon provider={profile.provider} />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="flex items-center gap-1 font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-muted)]">
                <CheckCircle2 size={11} aria-hidden="true" />
                {interpolateProvider(texts.providerChipLabel, providerName)}
              </span>
              <span className="truncate font-[family-name:var(--font-body)] text-[length:var(--text-input-value-size)] font-semibold text-[var(--color-text-strong)]">
                {profile.email}
              </span>
            </div>
          </div>

          {submitError && (
            <Alert tone="danger" title={texts.errorGenericTitle}>
              {submitError}
            </Alert>
          )}

          <form
            onSubmit={onSubmit}
            noValidate
            className="flex flex-col gap-[var(--space-form-stack)]"
            data-component-id="CMP-R002.C009-AUTH-CompleteForm"
            aria-busy={submitting || undefined}
          >
            {/* NOMBRE COMPLETO (prefilled desde el provider, editable) */}
            <div className="flex flex-col gap-[var(--space-input-stack)]">
              <Label htmlFor="sso-full-name" className={labelUppercaseClassName}>
                {texts.nameLabel}
              </Label>
              <Input
                id="sso-full-name"
                type="text"
                autoComplete="name"
                placeholder={texts.namePlaceholder}
                invalid={Boolean(errors.full_name)}
                className={`${inputClassName} ${errors.full_name ? inputErrorClassName : ''}`.trim()}
                aria-describedby={errors.full_name ? 'sso-full-name-error' : 'sso-full-name-hint'}
                data-component-id="CMP-R002.C009-AUTH-FullNameField"
                {...register('full_name')}
              />
              {errors.full_name ? (
                <span
                  id="sso-full-name-error"
                  role="alert"
                  className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]"
                >
                  {texts.nameInvalid}
                </span>
              ) : (
                <span
                  id="sso-full-name-hint"
                  className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-muted)]"
                >
                  {interpolateProvider(texts.namePrefilledHint, providerName)}
                </span>
              )}
            </div>

            {/* USERNAME (prefilled, editable) */}
            <div className="flex flex-col gap-[var(--space-input-stack)]">
              <Label htmlFor="sso-username" className={labelUppercaseClassName}>
                {texts.usernameLabel}
              </Label>
              <div className="relative">
                <User
                  size={16}
                  className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 text-[var(--color-text-muted)]"
                  aria-hidden="true"
                />
                <Input
                  id="sso-username"
                  type="text"
                  autoComplete="username"
                  placeholder={texts.usernamePlaceholder}
                  invalid={Boolean(errors.username)}
                  className={`${inputClassName} ${errors.username ? inputErrorClassName : ''}`.trim()}
                  aria-describedby={errors.username ? 'sso-username-error' : undefined}
                  data-component-id="CMP-R002.C009-AUTH-UsernameField"
                  {...register('username')}
                />
              </div>
              {errors.username && (
                <span
                  id="sso-username-error"
                  role="alert"
                  className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]"
                >
                  {texts.usernameInvalid}
                </span>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              eventId="auth.register.submit"
              loading={submitting}
              className={buttonPrimaryClassName}
              data-component-id="CMP-R002.C009-AUTH-SubmitButton"
            >
              {texts.next}
            </Button>

            {/* T&C implícito (espejo de register-view, sin checkboxes). */}
            <Text
              as="p"
              className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] leading-normal text-[var(--color-text-muted)]"
            >
              {texts.tcLead}{' '}
              <Link
                href={ROUTES.landing.legal.terms()}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
              >
                {texts.tcTermsLink}
              </Link>{' '}
              {texts.tcAnd}{' '}
              <Link
                href={ROUTES.landing.legal.privacy()}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
              >
                {texts.tcPrivacyLink}
              </Link>
              .
            </Text>
          </form>
        </div>
      </section>
    </div>
  );
}

// ─── Provider icon (consistente con SocialButton + login-sso) ────
function ProviderIcon({ provider }: { provider: AuthSsoProvider }) {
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
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
      <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}
