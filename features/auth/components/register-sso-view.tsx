'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Responsive mobile-first.
// Consume var(--brand-v2-*). Mismo patron que login/register/recovery/2fa.
//
// RegisterSsoView — visual puro del flow SSO completo /register/sso.
// Renderiza segun fase: verifying, completing (form), logged_in_redirect, error.
// El callback exchange + state machine viven en register-sso-container.tsx.
//
// NO importa `api/` (regla B8). PromoToggle es sub-componente legacy v1.

import { Link } from '@/lib/i18n/link';
import { CheckCircle2, Loader2, ShieldAlert, User } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';

import { AccentLine, Alert, BrandBadge, Checkbox, Input, Label, Pill, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import type { AuthInitialIntent, AuthSsoCallbackResponse, AuthSsoProvider } from '../api/contracts';
import { type AppliedPromo, PromoToggle, type PromoToggleTexts } from './promo-toggle';

type CallbackNeedsCompletion = Extract<AuthSsoCallbackResponse, { status: 'needs_completion' }>;

export type RegisterSsoFormValues = {
  username: string;
  accepted_terms: boolean;
  accepted_privacy: boolean;
  marketing_opt_in: boolean;
};

export type RegisterSsoFormApi = UseFormReturn<RegisterSsoFormValues>;

export type RegisterSsoPhase =
  | { kind: 'verifying' }
  | { kind: 'completing'; data: CallbackNeedsCompletion }
  | { kind: 'logged_in_redirect' }
  | { kind: 'error'; reasonText: string };

export interface RegisterSsoTexts {
  verifyingTitle: string;
  verifyingSubtitle: string;
  completingTitle: string;
  completingSubtitle: string;
  providerChipLabel: string;
  intentAthlete: string;
  intentPro: string;
  intentBusiness: string;
  namePrefilledHint: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  usernameInvalid: string;
  errorGenericTitle: string;
  errorTitle: string;
  backToRegister: string;
  cancel: string;
  submit: string;
  submitLoading: string;
  acceptTermsA: string;
  acceptTermsLink: string;
  acceptPrivacyA: string;
  acceptPrivacyLink: string;
  acceptMarketing: string;
  acceptRequiredAlert: string;
  promoTexts: PromoToggleTexts;
}

export interface RegisterSsoViewProps {
  phase: RegisterSsoPhase;
  provider: AuthSsoProvider | null;
  intent: AuthInitialIntent;
  appliedPromo: AppliedPromo | null;
  formApi: RegisterSsoFormApi;
  submitting: boolean;
  submitError: string | null;
  texts: RegisterSsoTexts;
  onIntentChange: (intent: AuthInitialIntent) => void;
  onPromoApply: (promo: AppliedPromo | null) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

const INTENTS: ReadonlyArray<{
  value: AuthInitialIntent;
  key: 'intentAthlete' | 'intentPro' | 'intentBusiness';
}> = [
  { value: 'athlete', key: 'intentAthlete' },
  { value: 'pro', key: 'intentPro' },
  { value: 'business', key: 'intentBusiness' },
];

const inputV2ClassName = [
  'h-[var(--brand-v2-size-input-height)]',
  'rounded-[var(--brand-v2-radius-pill)]',
  'border-0',
  'bg-[var(--brand-v2-color-surface-muted)]',
  'text-[var(--brand-v2-color-text-primary)]',
  'text-[length:var(--brand-v2-text-input-value-size)]',
  'font-[family-name:var(--brand-v2-font-family-body)]',
  'font-[number:var(--brand-v2-text-input-value-weight)]',
  'px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]',
  'shadow-none',
  'pl-10',
  'focus-visible:border-[var(--brand-v2-color-primary)]',
  'focus-visible:ring-[var(--brand-v2-color-primary)]',
].join(' ');

const inputV2ErrorClassName = 'border border-[var(--brand-v2-color-danger)]';

const buttonV2PrimaryClassName = [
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
  'inline-flex w-full items-center justify-center',
  'hover:bg-[var(--brand-v2-color-primary)] hover:opacity-95',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

const labelV2UppercaseClassName = [
  'font-[family-name:var(--brand-v2-font-family-display)]',
  'text-[length:var(--brand-v2-text-input-label-size)]',
  'font-[number:var(--brand-v2-text-input-label-weight)]',
  'uppercase tracking-wide',
  'text-[var(--brand-v2-color-text-primary)]',
].join(' ');

const cardWrapperClassName =
  'flex min-h-screen flex-col items-center justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)]';

const headingV2ClassName =
  'font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]';

const bodyV2ClassName =
  'font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]';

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
    intent,
    formApi,
    submitting,
    submitError,
    texts,
    onIntentChange,
    onPromoApply,
    onSubmit,
  } = props;

  const providerName = providerLabel(provider);

  // ─── Phase: VERIFYING / LOGGED_IN_REDIRECT (spinner) ───
  if (phase.kind === 'verifying' || phase.kind === 'logged_in_redirect') {
    return (
      <div
        className={cardWrapperClassName}
        data-brand="v2"
        data-page-id="PAGE-R002.C009-register-sso-verify"
      >
        <div
          className="flex w-full max-w-md flex-col items-center gap-[var(--brand-v2-space-form-stack)] text-center"
          data-component-id="CMP-R002.C009-AUTH-SsoVerifyCard"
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

  // ─── Phase: ERROR ───
  if (phase.kind === 'error') {
    return (
      <div
        className={cardWrapperClassName}
        data-brand="v2"
        data-page-id="PAGE-R002.C009-register-sso-error"
      >
        <div
          className="flex w-full max-w-md flex-col items-center gap-[var(--brand-v2-space-form-stack)] text-center"
          data-component-id="CMP-R002.C009-AUTH-SsoErrorCard"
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
            href={ROUTES.auth.signUp()}
            className={buttonV2PrimaryClassName}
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
    formState: { errors, isSubmitted },
  } = formApi;
  const requiredAlert = isSubmitted && (errors.accepted_terms || errors.accepted_privacy);

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R002.C009-register-sso-completing"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <BrandBadge tone="neutral" aria-label="TrainingView" />
          <Pill variant="solid" tone="primary">
            Casi dentro
          </Pill>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Casi</span>
            <span className="block">dentro.</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Solo unos datos más para terminar tu registro.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R002.C009-AUTH-SsoCompleteCard"
        >
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <h1 className={headingV2ClassName}>{texts.completingTitle}</h1>
            <p className={bodyV2ClassName}>
              {interpolateProvider(texts.completingSubtitle, providerName)}
            </p>
          </header>

          {/* Provider chip — verified badge con email del provider (read-only) */}
          <div
            className="flex items-center gap-[var(--brand-v2-space-checkbox-row)] rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]"
            data-component-id="CMP-R002.C009-AUTH-ProviderChip"
          >
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-page)]"
              aria-hidden="true"
            >
              <ProviderIcon provider={profile.provider} />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="flex items-center gap-1 font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] uppercase tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-secondary)]">
                <CheckCircle2 size={11} aria-hidden="true" />
                {interpolateProvider(texts.providerChipLabel, providerName)}
              </span>
              <span className="truncate font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-value-size)] font-semibold text-[var(--brand-v2-color-text-primary)]">
                {profile.email}
              </span>
            </div>
          </div>

          {/* INTENT TABS */}
          <div
            role="tablist"
            aria-label="Initial intent"
            className="flex h-11 items-center gap-1 rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] p-1"
            data-component-id="CMP-R002.C009-AUTH-IntentTabs"
          >
            {INTENTS.map(({ value, key }) => {
              const active = intent === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onIntentChange(value)}
                  className={cn(
                    'flex h-9 flex-1 items-center justify-center rounded-[var(--brand-v2-radius-pill)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-value-size)] transition',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-v2-color-primary)]',
                    active
                      ? 'bg-[var(--brand-v2-color-primary)] font-[number:var(--brand-v2-text-button-label-weight)] text-[var(--brand-v2-color-text-primary)]'
                      : 'font-medium text-[var(--brand-v2-color-text-secondary)] hover:text-[var(--brand-v2-color-text-primary)]',
                  )}
                  data-component-id={`CMP-R002.C009-AUTH-IntentTab-${value}`}
                >
                  {texts[key]}
                </button>
              );
            })}
          </div>

          {submitError && (
            <Alert tone="danger" title={texts.errorGenericTitle}>
              {submitError}
            </Alert>
          )}

          <form
            onSubmit={onSubmit}
            noValidate
            className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
            data-component-id="CMP-R002.C009-AUTH-CompleteForm"
          >
            {/* USERNAME (prefilled, editable) */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="sso-name" className={labelV2UppercaseClassName}>
                {texts.usernameLabel}
              </Label>
              <div className="relative">
                <User
                  size={16}
                  className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 text-[var(--brand-v2-color-text-secondary)]"
                  aria-hidden="true"
                />
                <Input
                  id="sso-name"
                  type="text"
                  autoComplete="username"
                  placeholder={texts.usernamePlaceholder}
                  invalid={Boolean(errors.username)}
                  className={`${inputV2ClassName} ${errors.username ? inputV2ErrorClassName : ''}`.trim()}
                  aria-describedby={errors.username ? 'sso-name-error' : 'sso-name-hint'}
                  data-component-id="CMP-R002.C009-AUTH-NameField"
                  {...register('username')}
                />
              </div>
              {errors.username ? (
                <span
                  id="sso-name-error"
                  role="alert"
                  className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
                >
                  {texts.usernameInvalid}
                </span>
              ) : (
                <span
                  id="sso-name-hint"
                  className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-secondary)]"
                >
                  {interpolateProvider(texts.namePrefilledHint, providerName)}
                </span>
              )}
            </div>

            {/* PROMO TOGGLE (sub-componente legacy v1, restyle pendiente) */}
            <PromoToggle onApply={onPromoApply} texts={texts.promoTexts} />

            {/* ACCEPTANCE */}
            <div className="flex flex-col gap-[var(--brand-v2-space-checkbox-row)] rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]">
              <label className="flex items-start gap-[var(--brand-v2-space-checkbox-row)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-checkbox-label-size)] text-[var(--brand-v2-color-text-primary)]">
                <Checkbox
                  className="rounded-[var(--brand-v2-radius-checkbox)] border-[1.5px] border-[var(--brand-v2-color-border-checkbox)]"
                  data-component-id="CMP-R002.C009-AUTH-AcceptTerms"
                  {...register('accepted_terms')}
                />
                <span>
                  {texts.acceptTermsA}{' '}
                  <Link
                    href={ROUTES.landing.legal.terms()}
                    className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {texts.acceptTermsLink}
                  </Link>
                </span>
              </label>
              <label className="flex items-start gap-[var(--brand-v2-space-checkbox-row)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-checkbox-label-size)] text-[var(--brand-v2-color-text-primary)]">
                <Checkbox
                  className="rounded-[var(--brand-v2-radius-checkbox)] border-[1.5px] border-[var(--brand-v2-color-border-checkbox)]"
                  data-component-id="CMP-R002.C009-AUTH-AcceptPrivacy"
                  {...register('accepted_privacy')}
                />
                <span>
                  {texts.acceptPrivacyA}{' '}
                  <Link
                    href={ROUTES.landing.legal.privacy()}
                    className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {texts.acceptPrivacyLink}
                  </Link>
                </span>
              </label>
              <label className="flex items-start gap-[var(--brand-v2-space-checkbox-row)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-checkbox-label-size)] text-[var(--brand-v2-color-text-primary)]">
                <Checkbox
                  className="rounded-[var(--brand-v2-radius-checkbox)] border-[1.5px] border-[var(--brand-v2-color-border-checkbox)]"
                  data-component-id="CMP-R002.C009-AUTH-AcceptMarketing"
                  {...register('marketing_opt_in')}
                />
                <span>{texts.acceptMarketing}</span>
              </label>
            </div>

            {requiredAlert && (
              <p
                role="alert"
                className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]"
              >
                {texts.acceptRequiredAlert}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={buttonV2PrimaryClassName}
              data-component-id="CMP-R002.C009-AUTH-SubmitButton"
            >
              {submitting ? texts.submitLoading : texts.submit}
            </button>

            <Text
              as="p"
              className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]"
            >
              <Link
                href={ROUTES.auth.signUp()}
                className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
                data-component-id="CMP-R002.C009-AUTH-CancelLink-bottom"
              >
                {texts.cancel}
              </Link>
            </Text>
          </form>
        </div>
      </section>
    </div>
  );
}

// ─── Provider icon (consistente con SocialButton + login-sso) ────────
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
