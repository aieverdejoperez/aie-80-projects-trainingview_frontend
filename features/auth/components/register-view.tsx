// RegisterView — presentación pura del paso 1 del wizard registro.
//
// Recibe formApi (RHF typed), handlers, textos y estado desde el container.
// NO importa api/. Tests pasan formApi mock.
//
// TV-176 — Fase 2A migración UI auth.

'use client';

import { Check, Lock, Mail, User } from 'lucide-react';
import Link from 'next/link';
import type { UseFormReturn } from 'react-hook-form';

import { Alert, Button, Checkbox, PasswordField, SocialButton, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import type { AuthInitialIntent, AuthSsoProvider } from '../api/contracts';
// ↑ type-only import permitido por B8: el view debe conocer los tipos del contract
//   para tipar correctamente sus props (intent + ssoLoading), pero NO importa
//   funciones del api layer.
import { type PasswordStrengthLabels, PasswordStrengthMeter } from './password-strength';
import { type AppliedPromo, PromoToggle, type PromoToggleTexts } from './promo-toggle';
import type { RegisterFormValues } from './register-schema';

export type RegisterFormApi = UseFormReturn<RegisterFormValues>;

export type RegisterEmailStatusState =
  | null
  | { status: 'available' | 'pending_verification' | 'registered'; checking: false }
  | { status: null; checking: true };

export type RegisterErrorKind = 'email_exists' | 'generic' | null;

export interface RegisterTexts {
  title: string;
  intentAthlete: string;
  intentPro: string;
  intentBusiness: string;
  ssoGoogle: string;
  ssoApple: string;
  ssoMicrosoft: string;
  divider: string;
  emailExists: string;
  errorGenericTitle: string;
  errorGenericBody: string;
  usernameLabel: string;
  usernamePlaceholder: string;
  usernameInvalid: string;
  emailLabel: string;
  emailPlaceholder: string;
  emailInvalid: string;
  emailAvailable: string;
  emailPendingBody: string;
  emailPendingCta: string;
  emailRegisteredBody: string;
  emailRegisteredCta: string;
  emailChecking: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  passwordMin: string;
  passwordConfirmLabel: string;
  passwordConfirmPlaceholder: string;
  passwordConfirmMismatch: string;
  showPassword: string;
  hidePassword: string;
  strengthLabels: PasswordStrengthLabels;
  promoTexts: PromoToggleTexts;
  acceptTermsA: string;
  acceptTermsLink: string;
  acceptPrivacyA: string;
  acceptPrivacyLink: string;
  acceptMarketing: string;
  acceptRequiredAlert: string;
  submit: string;
  submitLoading: string;
  haveAccountQ: string;
  loginLink: string;
}

const INTENTS: ReadonlyArray<{
  value: AuthInitialIntent;
  key: 'intentAthlete' | 'intentPro' | 'intentBusiness';
}> = [
  { value: 'athlete', key: 'intentAthlete' },
  { value: 'pro', key: 'intentPro' },
  { value: 'business', key: 'intentBusiness' },
];

export interface RegisterViewProps {
  formApi: RegisterFormApi;
  intent: AuthInitialIntent;
  emailStatus: RegisterEmailStatusState;
  ssoLoading: AuthSsoProvider | null;
  submitting: boolean;
  errorKind: RegisterErrorKind;
  errorMessage?: string;
  texts: RegisterTexts;
  onIntentChange: (value: AuthInitialIntent) => void;
  onEmailBlur: (value: string) => void;
  onEmailChangeReset: () => void;
  onEmailPendingContinue: (email: string) => void;
  onSsoClick: (provider: AuthSsoProvider) => void;
  onPromoApply: (promo: AppliedPromo | null) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

export function RegisterView(props: RegisterViewProps) {
  const {
    formApi,
    intent,
    emailStatus,
    ssoLoading,
    submitting,
    errorKind,
    errorMessage,
    texts,
    onIntentChange,
    onEmailBlur,
    onEmailChangeReset,
    onEmailPendingContinue,
    onSsoClick,
    onPromoApply,
    onSubmit,
  } = props;

  const {
    register,
    watch,
    formState: { errors, isSubmitted },
  } = formApi;

  const passwordValue = watch('password');
  const requiredAlert = isSubmitted && (errors.accepted_terms || errors.accepted_privacy);

  return (
    <>
      <Text
        as="h1"
        size="2xl"
        weight="bold"
        tone="strong"
        family="display"
        className="mb-4 tracking-[-0.02em]"
      >
        {texts.title}
      </Text>

      {/* INTENT TABS */}
      <div
        role="tablist"
        aria-label="Initial intent"
        className="mb-4 flex h-11 items-center gap-1 rounded-[var(--radius-md)] bg-[var(--color-surface-muted)] p-0.5"
        data-component-id="CMP-R002.C006-AUTH-IntentTabs"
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
                'flex h-10 flex-1 items-center justify-center rounded-[var(--radius-sm)] text-[13px] transition',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                active
                  ? 'bg-[var(--color-surface)] font-bold text-[var(--color-primary)] shadow-[var(--shadow-sm)]'
                  : 'font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)]',
              )}
              data-component-id={`CMP-R002.C006-AUTH-IntentTab-${value}`}
            >
              {texts[key]}
            </button>
          );
        })}
      </div>

      {/* SSO */}
      <div className="flex flex-col gap-2.5">
        <SocialButton
          provider="google"
          onClick={() => onSsoClick('google')}
          disabled={ssoLoading !== null || submitting}
          data-component-id="CMP-R002.C006-AUTH-SsoGoogle"
        >
          {texts.ssoGoogle}
        </SocialButton>
        <SocialButton
          provider="apple"
          onClick={() => onSsoClick('apple')}
          disabled={ssoLoading !== null || submitting}
          data-component-id="CMP-R002.C006-AUTH-SsoApple"
        >
          {texts.ssoApple}
        </SocialButton>
        <SocialButton
          provider="microsoft"
          onClick={() => onSsoClick('microsoft')}
          disabled={ssoLoading !== null || submitting}
          data-component-id="CMP-R002.C006-AUTH-SsoMicrosoft"
        >
          {texts.ssoMicrosoft}
        </SocialButton>
      </div>

      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-[var(--color-border)]" aria-hidden="true" />
        <Text size="xs" weight="medium" tone="muted" className="uppercase tracking-[0.06em]">
          {texts.divider}
        </Text>
        <span className="h-px flex-1 bg-[var(--color-border)]" aria-hidden="true" />
      </div>

      {errorKind === 'email_exists' && (
        <Alert tone="warn" title={texts.emailExists} className="mb-4">
          <Link href="/login" className="font-semibold underline">
            {texts.loginLink}
          </Link>
        </Alert>
      )}
      {errorKind === 'generic' && (
        <Alert tone="danger" title={texts.errorGenericTitle} className="mb-4">
          {errorMessage ?? texts.errorGenericBody}
        </Alert>
      )}

      <form
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-3.5"
        data-component-id="CMP-R002.C006-AUTH-RegisterForm"
        aria-busy={submitting || undefined}
      >
        {/* USERNAME */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-name" className="text-[12px] font-semibold text-[var(--color-text)]">
            {texts.usernameLabel}
          </label>
          <div className="relative">
            <User
              size={16}
              className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              id="reg-name"
              type="text"
              autoComplete="username"
              placeholder={texts.usernamePlaceholder}
              aria-invalid={Boolean(errors.username) || undefined}
              aria-describedby={errors.username ? 'reg-name-error' : undefined}
              className={cn(
                'h-12 w-full rounded-[var(--radius-md)] border bg-[var(--color-surface)] pr-3.5 pl-10 text-[15px] outline-none transition',
                'border-[var(--color-border)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-soft)]',
                errors.username &&
                  'border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
              )}
              data-component-id="CMP-R002.C006-AUTH-NameField"
              {...register('username')}
            />
          </div>
          {errors.username && (
            <span
              id="reg-name-error"
              role="alert"
              className="text-[11px] font-medium text-[var(--color-danger)]"
            >
              {texts.usernameInvalid}
            </span>
          )}
        </div>

        {/* EMAIL — onBlur 3 estados */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-email" className="text-[12px] font-semibold text-[var(--color-text)]">
            {texts.emailLabel}
          </label>
          <div className="relative">
            <Mail
              size={16}
              className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            {emailStatus && !emailStatus.checking && emailStatus.status === 'available' && (
              <Check
                size={16}
                className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-3.5 text-[var(--color-success)]"
                aria-hidden="true"
              />
            )}
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder={texts.emailPlaceholder}
              aria-invalid={Boolean(errors.email) || undefined}
              aria-describedby={
                errors.email ? 'reg-email-error' : emailStatus ? 'reg-email-status' : undefined
              }
              className={cn(
                'h-12 w-full rounded-[var(--radius-md)] border bg-[var(--color-surface)] pr-10 pl-10 text-[15px] outline-none transition',
                'border-[var(--color-border)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-soft)]',
                emailStatus?.status === 'available' &&
                  'border-[var(--color-success)] focus:border-[var(--color-success)] focus:ring-[color-mix(in_oklch,var(--color-success)_20%,transparent)]',
                emailStatus?.status === 'pending_verification' &&
                  'border-[var(--color-warn)] focus:border-[var(--color-warn)] focus:ring-[color-mix(in_oklch,var(--color-warn)_20%,transparent)]',
                emailStatus?.status === 'registered' &&
                  'border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
                errors.email &&
                  'border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
              )}
              data-component-id="CMP-R002.C006-AUTH-EmailField"
              data-email-status={emailStatus?.status ?? undefined}
              {...register('email', {
                onBlur: (e) => onEmailBlur(e.target.value),
                onChange: onEmailChangeReset,
              })}
            />
          </div>
          {errors.email && (
            <span
              id="reg-email-error"
              role="alert"
              className="text-[11px] font-medium text-[var(--color-danger)]"
            >
              {texts.emailInvalid}
            </span>
          )}
          {!errors.email && emailStatus?.status === 'available' && (
            <span
              id="reg-email-status"
              className="text-[11px] font-medium text-[var(--color-success)]"
            >
              {texts.emailAvailable}
            </span>
          )}
          {!errors.email && emailStatus?.status === 'pending_verification' && (
            <div
              id="reg-email-status"
              className="flex items-center gap-2 text-[11px] font-medium text-[var(--color-warn)]"
            >
              <span>{texts.emailPendingBody}</span>
              <button
                type="button"
                onClick={() => {
                  const v = (document.getElementById('reg-email') as HTMLInputElement | null)
                    ?.value;
                  if (v) onEmailPendingContinue(v);
                }}
                className="font-semibold text-[var(--color-warn)] underline-offset-4 hover:underline"
              >
                {texts.emailPendingCta}
              </button>
            </div>
          )}
          {!errors.email && emailStatus?.status === 'registered' && (
            <span
              id="reg-email-status"
              className="text-[11px] font-medium text-[var(--color-danger)]"
            >
              {texts.emailRegisteredBody}{' '}
              <Link href="/login" className="font-semibold underline-offset-4 hover:underline">
                {texts.emailRegisteredCta}
              </Link>
            </span>
          )}
          {emailStatus?.checking && (
            <span id="reg-email-status" className="text-[11px] text-[var(--color-text-muted)]">
              {texts.emailChecking}
            </span>
          )}
        </div>

        {/* PASSWORD */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reg-password"
            className="text-[12px] font-semibold text-[var(--color-text)]"
          >
            {texts.passwordLabel}
          </label>
          <PasswordField
            id="reg-password"
            autoComplete="new-password"
            placeholder={texts.passwordPlaceholder}
            invalid={Boolean(errors.password)}
            showLabel={texts.showPassword}
            hideLabel={texts.hidePassword}
            leadingIcon={<Lock size={16} aria-hidden="true" />}
            data-component-id="CMP-R002.C006-AUTH-PasswordField"
            {...register('password')}
          />
          {errors.password && (
            <span
              id="reg-password-error"
              role="alert"
              className="text-[11px] font-medium text-[var(--color-danger)]"
            >
              {texts.passwordMin}
            </span>
          )}
          <PasswordStrengthMeter password={passwordValue} labels={texts.strengthLabels} />
        </div>

        {/* PASSWORD CONFIRM */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reg-password-confirm"
            className="text-[12px] font-semibold text-[var(--color-text)]"
          >
            {texts.passwordConfirmLabel}
          </label>
          <PasswordField
            id="reg-password-confirm"
            autoComplete="new-password"
            placeholder={texts.passwordConfirmPlaceholder}
            invalid={Boolean(errors.password_confirm)}
            showLabel={texts.showPassword}
            hideLabel={texts.hidePassword}
            leadingIcon={<Lock size={16} aria-hidden="true" />}
            data-component-id="CMP-R002.C006-AUTH-PasswordConfirmField"
            {...register('password_confirm')}
          />
          {errors.password_confirm && (
            <span
              id="reg-password-confirm-error"
              role="alert"
              className="text-[11px] font-medium text-[var(--color-danger)]"
            >
              {texts.passwordConfirmMismatch}
            </span>
          )}
        </div>

        {/* PROMO */}
        <PromoToggle onApply={onPromoApply} texts={texts.promoTexts} />

        {/* ACCEPTANCE */}
        <div className="flex flex-col gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-border-soft)] bg-[var(--color-surface-muted)] p-3">
          <label className="flex items-start gap-2 text-[13px] text-[var(--color-text)]">
            <Checkbox
              data-component-id="CMP-R002.C006-AUTH-AcceptTerms"
              {...register('accepted_terms')}
            />
            <span>
              {texts.acceptTermsA}{' '}
              <Link
                href="/legal/terms"
                className="font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                {texts.acceptTermsLink}
              </Link>
            </span>
          </label>
          <label className="flex items-start gap-2 text-[13px] text-[var(--color-text)]">
            <Checkbox
              data-component-id="CMP-R002.C006-AUTH-AcceptPrivacy"
              {...register('accepted_privacy')}
            />
            <span>
              {texts.acceptPrivacyA}{' '}
              <Link
                href="/legal/privacy"
                className="font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                {texts.acceptPrivacyLink}
              </Link>
            </span>
          </label>
          <label className="flex items-start gap-2 text-[13px] text-[var(--color-text)]">
            <Checkbox
              data-component-id="CMP-R002.C006-AUTH-AcceptMarketing"
              {...register('marketing_opt_in')}
            />
            <span>{texts.acceptMarketing}</span>
          </label>
        </div>

        {requiredAlert && (
          <p role="alert" className="text-[12px] font-medium text-[var(--color-danger)]">
            {texts.acceptRequiredAlert}
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          eventId="auth.register.submit"
          loading={submitting}
          data-component-id="CMP-R002.C006-AUTH-SubmitButton"
        >
          {submitting ? texts.submitLoading : texts.submit}
        </Button>

        <Text size="sm" tone="muted" align="center">
          {texts.haveAccountQ}{' '}
          <Link
            href="/login"
            className="font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
            data-component-id="CMP-R002.C006-AUTH-LoginLink-bottom"
          >
            {texts.loginLink}
          </Link>
        </Text>
      </form>
    </>
  );
}
