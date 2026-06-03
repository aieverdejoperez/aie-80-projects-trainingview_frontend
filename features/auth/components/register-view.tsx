'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-01. Responsive mobile-first.
// Consume var(--brand-v2-*). Mismo patron que login-view (shell + tokens).
//
// RegisterView — presentación pura del paso 1 del wizard registro en branding v2.
//
// Recibe formApi (RHF typed), handlers, textos y estado desde el container.
// NO importa api/ (regla B8). Tests pasan formApi mock.
//
// Layout responsive (un solo CSS):
//   - Mobile (<1024px, Figma 9405:133): stack vertical. Hero compacto arriba
//     ("ÚNETE AL EQUIPO" headline 26/32/-0.5px). Form abajo full-width.
//   - Desktop (>=1024px): split-hero 50/50. HeroLeft px-72 py-60. HeroRight con
//     columna fija 420px.
//
// Sub-componentes legacy (PasswordStrengthMeter, PromoToggle) renderizan dentro
// del form v2 pero conservan estilo v1. Pendiente migración separada.
//
// TV-176 (split inicial) + branding v2 (2026-06-01).

import { Link } from '@/lib/i18n/link';
import { Zap } from 'lucide-react';
import Image from 'next/image';
import type { UseFormReturn } from 'react-hook-form';

import {
  AccentLine,
  Alert,
  BrandLogo,
  Button,
  Checkbox,
  Input,
  Label,
  Pill,
  SocialButton,
  Text,
} from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import type { AuthInitialIntent, AuthSsoProvider } from '../api/contracts';
// type-only import permitido por B8: el view debe conocer los tipos del contract
// para tipar correctamente sus props (intent + ssoLoading), pero NO importa
// funciones del api layer.
import {
  buttonV2PrimaryClassName,
  inputV2ClassName,
  inputV2ErrorClassName,
  labelV2UppercaseClassName,
  socialButtonV2ClassName,
} from './auth-v2-styles';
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
  ssoFacebook: string;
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

const SSO_PROVIDERS: ReadonlyArray<{
  value: AuthSsoProvider;
  key: 'ssoGoogle' | 'ssoApple' | 'ssoMicrosoft' | 'ssoFacebook';
}> = [
  { value: 'google', key: 'ssoGoogle' },
  { value: 'apple', key: 'ssoApple' },
  { value: 'microsoft', key: 'ssoMicrosoft' },
  { value: 'facebook', key: 'ssoFacebook' },
];

const inlineErrorClassName =
  'font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]';

const inlineHintClassName =
  'font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-secondary)]';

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
    <div
      data-brand="v2"
      data-page-id="PAGE-R002.C006-register-account"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--brand-v2-color-surface-page)] lg:grid lg:grid-cols-2 lg:bg-transparent"
    >
      {/* Foto de fondo — solo MÓVIL: backdrop superior anclado arriba (Figma 9405). */}
      <Image
        src="/auth-hero-performance.jpg"
        alt=""
        aria-hidden
        width={480}
        height={460}
        priority
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[460px] w-full select-none object-cover object-top opacity-10 grayscale lg:hidden"
      />

      {/* HERO — idéntico al de login (foto + logo + pill + caption). */}
      <aside
        className="relative z-10 flex flex-col gap-[var(--brand-v2-space-hero-stack)] overflow-hidden bg-transparent px-[var(--brand-v2-space-mobile-x)] pt-[var(--brand-v2-space-mobile-y)] pb-[var(--brand-v2-space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--brand-v2-color-surface-hero-bg)] lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        {/* Foto del hero — solo DESKTOP (en móvil usa el backdrop superior) */}
        <Image
          src="/auth-hero-performance.jpg"
          alt=""
          fill
          priority
          sizes="50vw"
          className="pointer-events-none hidden select-none object-cover opacity-10 grayscale lg:block"
        />

        {/* Lockup: isotipo + wordmark */}
        <div className="relative z-10 flex items-center gap-2">
          <BrandLogo aria-label="" className="h-7 w-auto" />
          <p className="font-[family-name:var(--brand-v2-text-wordmark-font)] text-[length:var(--brand-v2-text-wordmark-size)] font-[number:var(--brand-v2-text-wordmark-weight)] italic leading-[var(--brand-v2-text-wordmark-line-height)] tracking-[var(--brand-v2-text-wordmark-letter-spacing)] text-[var(--brand-v2-color-text-primary)]">
            TRAININGVIEW
          </p>
        </div>

        {/* Bloque central: pill + titular + accent — solo desktop (en móvil
            recarga; se deja solo el logo + 'Crea tu cuenta'). */}
        <div className="relative z-10 hidden flex-col gap-[var(--brand-v2-space-hero-stack)] lg:flex">
          <Pill variant="solid" tone="primary" className="self-start">
            Performance
          </Pill>
          <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Únete</span>
            <span className="block">al</span>
            <span className="block text-[var(--brand-v2-color-primary)]">equipo.</span>
          </h1>
          <AccentLine orientation="horizontal" size="md" />
        </div>

        {/* Caption inferior con icono rayo — solo desktop */}
        <div className="relative z-10 hidden items-center gap-[var(--brand-v2-space-checkbox-row)] lg:flex">
          <Zap
            aria-hidden="true"
            className="h-[var(--brand-v2-size-icon-md)] w-[var(--brand-v2-size-icon-md)] text-[var(--brand-v2-color-text-caption)]"
            fill="currentColor"
          />
          <Text
            as="span"
            className="font-[family-name:var(--brand-v2-text-caption-wide-font)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase leading-[var(--brand-v2-text-caption-wide-line-height)] tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-caption)]"
          >
            Optimización de alto rendimiento
          </Text>
        </div>
      </aside>

      {/* FORM — abajo en mobile (stack), panel derecho 50% en desktop */}
      <section
        className="relative z-10 flex flex-1 items-start justify-center bg-transparent px-[var(--brand-v2-space-mobile-x)] pt-[var(--brand-v2-space-hero-stack)] pb-[var(--brand-v2-space-mobile-y)] lg:items-center lg:bg-[var(--brand-v2-color-surface-page)] lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R002.C006-AUTH-RegisterCard"
        >
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              {texts.title}
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              {texts.haveAccountQ}{' '}
              <Link
                href={ROUTES.auth.login()}
                className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
                data-component-id="CMP-R002.C006-AUTH-LoginLink-top"
              >
                {texts.loginLink}
              </Link>
            </p>
          </header>

          {/* INTENT TABS — restyled v2 (pill segmented) */}
          <div
            role="tablist"
            aria-label="Initial intent"
            className="flex h-11 items-center gap-1 rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-surface-muted)] p-1"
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
                    'flex h-9 flex-1 items-center justify-center rounded-[var(--brand-v2-radius-pill)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-value-size)] transition',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-v2-color-primary)]',
                    active
                      ? 'bg-[var(--brand-v2-color-primary)] font-[number:var(--brand-v2-text-button-label-weight)] text-[var(--brand-v2-color-text-primary)]'
                      : 'font-medium text-[var(--brand-v2-color-text-secondary)] hover:text-[var(--brand-v2-color-text-primary)]',
                  )}
                  data-component-id={`CMP-R002.C006-AUTH-IntentTab-${value}`}
                >
                  {texts[key]}
                </button>
              );
            })}
          </div>

          {errorKind === 'email_exists' && (
            <Alert tone="warn" title={texts.emailExists}>
              <Link href={ROUTES.auth.login()} className="font-semibold underline">
                {texts.loginLink}
              </Link>
            </Alert>
          )}
          {errorKind === 'generic' && (
            <Alert tone="danger" title={texts.errorGenericTitle}>
              {errorMessage ?? texts.errorGenericBody}
            </Alert>
          )}

          <form
            onSubmit={onSubmit}
            noValidate
            className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
            data-component-id="CMP-R002.C006-AUTH-RegisterForm"
            aria-busy={submitting || undefined}
          >
            {/* USERNAME */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="reg-name" className={labelV2UppercaseClassName}>
                {texts.usernameLabel}
              </Label>
              <Input
                id="reg-name"
                type="text"
                autoComplete="username"
                placeholder={texts.usernamePlaceholder}
                invalid={Boolean(errors.username)}
                className={`${inputV2ClassName} ${errors.username ? inputV2ErrorClassName : ''}`.trim()}
                aria-describedby={errors.username ? 'reg-name-error' : undefined}
                data-component-id="CMP-R002.C006-AUTH-NameField"
                {...register('username')}
              />
              {errors.username && (
                <span id="reg-name-error" role="alert" className={inlineErrorClassName}>
                  {texts.usernameInvalid}
                </span>
              )}
            </div>

            {/* EMAIL — onBlur 3 estados */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="reg-email" className={labelV2UppercaseClassName}>
                {texts.emailLabel}
              </Label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder={texts.emailPlaceholder}
                invalid={Boolean(errors.email) || emailStatus?.status === 'registered'}
                className={cn(
                  inputV2ClassName,
                  (errors.email || emailStatus?.status === 'registered') && inputV2ErrorClassName,
                )}
                aria-describedby={
                  errors.email ? 'reg-email-error' : emailStatus ? 'reg-email-status' : undefined
                }
                data-component-id="CMP-R002.C006-AUTH-EmailField"
                data-email-status={emailStatus?.status ?? undefined}
                {...register('email', {
                  onBlur: (e) => onEmailBlur(e.target.value),
                  onChange: onEmailChangeReset,
                })}
              />
              {errors.email && (
                <span id="reg-email-error" role="alert" className={inlineErrorClassName}>
                  {texts.emailInvalid}
                </span>
              )}
              {!errors.email && emailStatus?.status === 'available' && (
                <span id="reg-email-status" className={inlineHintClassName}>
                  {texts.emailAvailable}
                </span>
              )}
              {!errors.email && emailStatus?.status === 'pending_verification' && (
                <div
                  id="reg-email-status"
                  className={`${inlineHintClassName} flex items-center gap-2`}
                >
                  <span>{texts.emailPendingBody}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const v = (document.getElementById('reg-email') as HTMLInputElement | null)
                        ?.value;
                      if (v) onEmailPendingContinue(v);
                    }}
                    className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
                  >
                    {texts.emailPendingCta}
                  </button>
                </div>
              )}
              {!errors.email && emailStatus?.status === 'registered' && (
                <span id="reg-email-status" className={inlineErrorClassName}>
                  {texts.emailRegisteredBody}{' '}
                  <Link
                    href={ROUTES.auth.login()}
                    className="font-semibold underline-offset-4 hover:underline"
                  >
                    {texts.emailRegisteredCta}
                  </Link>
                </span>
              )}
              {emailStatus?.checking && (
                <span id="reg-email-status" className={inlineHintClassName}>
                  {texts.emailChecking}
                </span>
              )}
            </div>

            {/* PASSWORD */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="reg-password" className={labelV2UppercaseClassName}>
                {texts.passwordLabel}
              </Label>
              <Input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                placeholder={texts.passwordPlaceholder}
                invalid={Boolean(errors.password)}
                className={`${inputV2ClassName} ${errors.password ? inputV2ErrorClassName : ''}`.trim()}
                aria-describedby={errors.password ? 'reg-password-error' : undefined}
                data-component-id="CMP-R002.C006-AUTH-PasswordField"
                {...register('password')}
              />
              {errors.password && (
                <span id="reg-password-error" role="alert" className={inlineErrorClassName}>
                  {texts.passwordMin}
                </span>
              )}
              <PasswordStrengthMeter password={passwordValue} labels={texts.strengthLabels} />
            </div>

            {/* PASSWORD CONFIRM */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="reg-password-confirm" className={labelV2UppercaseClassName}>
                {texts.passwordConfirmLabel}
              </Label>
              <Input
                id="reg-password-confirm"
                type="password"
                autoComplete="new-password"
                placeholder={texts.passwordConfirmPlaceholder}
                invalid={Boolean(errors.password_confirm)}
                className={`${inputV2ClassName} ${errors.password_confirm ? inputV2ErrorClassName : ''}`.trim()}
                aria-describedby={
                  errors.password_confirm ? 'reg-password-confirm-error' : undefined
                }
                data-component-id="CMP-R002.C006-AUTH-PasswordConfirmField"
                {...register('password_confirm')}
              />
              {errors.password_confirm && (
                <span id="reg-password-confirm-error" role="alert" className={inlineErrorClassName}>
                  {texts.passwordConfirmMismatch}
                </span>
              )}
            </div>

            {/* PROMO — sub-componente legacy, restyle pendiente */}
            <PromoToggle onApply={onPromoApply} texts={texts.promoTexts} />

            {/* ACCEPTANCE */}
            <div className="flex flex-col gap-[var(--brand-v2-space-checkbox-row)]">
              <label className="flex items-start gap-[var(--brand-v2-space-checkbox-row)] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-checkbox-label-size)] text-[var(--brand-v2-color-text-primary)]">
                <Checkbox
                  className="rounded-[var(--brand-v2-radius-checkbox)] border-[1.5px] border-[var(--brand-v2-color-border-checkbox)]"
                  data-component-id="CMP-R002.C006-AUTH-AcceptTerms"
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
                  data-component-id="CMP-R002.C006-AUTH-AcceptPrivacy"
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
                  data-component-id="CMP-R002.C006-AUTH-AcceptMarketing"
                  {...register('marketing_opt_in')}
                />
                <span>{texts.acceptMarketing}</span>
              </label>
            </div>

            {requiredAlert && (
              <p role="alert" className={inlineErrorClassName}>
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
              className={buttonV2PrimaryClassName}
              data-component-id="CMP-R002.C006-AUTH-SubmitButton"
            >
              {submitting ? texts.submitLoading : texts.submit}
            </Button>
          </form>

          {/* DIVIDER + SSO ROW */}
          <SsoBlock
            ssoLoading={ssoLoading}
            submitting={submitting}
            texts={texts}
            onSsoClick={onSsoClick}
          />

          <Text
            as="p"
            className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]"
          >
            {texts.haveAccountQ}{' '}
            <Link
              href={ROUTES.auth.login()}
              className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
              data-component-id="CMP-R002.C006-AUTH-LoginLink-bottom"
            >
              {texts.loginLink}
            </Link>
          </Text>
        </div>
      </section>
    </div>
  );
}

interface SsoBlockProps {
  ssoLoading: AuthSsoProvider | null;
  submitting: boolean;
  texts: RegisterTexts;
  onSsoClick: (provider: AuthSsoProvider) => void;
}

function SsoBlock({ ssoLoading, submitting, texts, onSsoClick }: SsoBlockProps) {
  return (
    <div className="flex flex-col gap-[var(--brand-v2-space-form-stack)]">
      <div
        className="flex items-center gap-[var(--brand-v2-space-divider-gap)]"
        role="separator"
        aria-label={texts.divider}
      >
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-[var(--brand-v2-color-border-divider)]"
        />
        <Text
          as="span"
          className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-caption-wide-size)] font-[number:var(--brand-v2-text-caption-wide-weight)] uppercase leading-[var(--brand-v2-text-caption-wide-line-height)] tracking-[var(--brand-v2-text-caption-wide-letter-spacing)] text-[var(--brand-v2-color-text-caption)]"
        >
          {texts.divider}
        </Text>
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-[var(--brand-v2-color-border-divider)]"
        />
      </div>

      <div
        className="flex items-center justify-center gap-[var(--brand-v2-space-oauth-row)]"
        data-component-id="CMP-R002.C006-AUTH-OAuthRow"
      >
        {SSO_PROVIDERS.map(({ value, key }) => (
          <SocialButton
            key={value}
            provider={value}
            aria-label={texts[key]}
            onClick={() => onSsoClick(value)}
            disabled={ssoLoading !== null || submitting}
            className={socialButtonV2ClassName}
            data-component-id={`CMP-R002.C006-AUTH-Sso${value.charAt(0).toUpperCase()}${value.slice(1)}`}
          >
            {texts[key]}
          </SocialButton>
        ))}
      </div>
    </div>
  );
}
