// figma-frame: /auth/sign-up/verify
'use client';

// import type { RegisterVerifyProps } from './register-verify-view-props';
import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Responsive mobile-first.
// Consume var(--*). Mismo patron que login/register/recovery/2fa/magic-link.
//
// RegisterVerifyView — visual puro del paso 2 del wizard registro
// (verificación email con OTP 6 dígitos + resend cooldown).
//
// El view incluye su propio shell v2 (split-hero responsive). Container ya NO
// debe envolver con AuthSplitShell. NO importa `api/` (regla B8).
//
// Parte de TV-178 (split inicial) + branding v2 (2026-06-02).

import { LAURENT_PENDING_DICTIONARIES } from '@/lib/i18n/dictionaries/laurent-pending';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { Mail } from 'lucide-react';

import { AccentLine, Alert, BrandLockup, Button, OtpInput, Pill, Text } from '@/shared/ui';

export interface RegisterVerifyViewProps {
  email: string;
  code: string;
  errorMessage?: string;
  successMessage?: string;
  resendError?: string;
  hintCode?: string;
  cooldownSeconds: number;
  submitting: boolean;
  resending: boolean;
  texts: RegisterVerifyTexts;
  onCodeChange: (value: string) => void;
  onSubmit: () => void;
  onResend: () => void;
  onChangeEmail: () => void;
}

export interface RegisterVerifyTexts {
  title: string;
  subtitleA: string;
  subtitleB: string;
  submit: string;
  submitLoading: string;
  resend: string;
  resendCooldown: (seconds: number) => string;
  changeEmail: string;
  errorInvalid: string;
  errorExpired: string;
}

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
  'hover:bg-[var(--color-primary)] hover:opacity-95',
  'data-[loading]:opacity-[var(--opacity-button-loading)]',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

const buttonGhostClassName = [
  'h-auto',
  'rounded-[var(--radius-pill)]',
  'bg-transparent',
  'text-[var(--color-text-strong)]',
  'px-[var(--space-input-px)] py-[var(--space-input-py)]',
  'font-[family-name:var(--font-body)]',
  'font-[number:var(--text-button-label-weight)]',
  'text-[length:var(--text-body-hint-size)]',
  'shadow-none',
  'border-0',
  'hover:bg-[var(--color-surface-muted)]',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

export function RegisterVerifyView(props: RegisterVerifyViewProps) {
  const tp = useDict(LAURENT_PENDING_DICTIONARIES);
  const {
    email,
    code,
    errorMessage,
    successMessage,
    resendError,
    hintCode,
    cooldownSeconds,
    submitting,
    resending,
    texts,
    onCodeChange,
    onSubmit,
    onResend,
    onChangeEmail,
  } = props;

  return (
    <div
      data-page-id="PAGE-R002.C007-register-verify"
      className="flex min-h-screen flex-col lg:grid lg:h-screen lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--space-hero-stack)] bg-[var(--color-surface-inset)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        {/* Logo arriba, SOLO y como hijo directo del panel — markup idéntico a login. */}
        <Link
          href="/"
          aria-label={tp.nav_aria_home}
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        {/* Pill (encima del titular, como el "PERFORMANCE" de login) + titular + accent + lead. */}
        <div className="flex flex-col gap-[var(--space-hero-stack)]">
          <Pill variant="solid" tone="primary" className="w-fit">
            Verificación
          </Pill>
          <p className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block">{tp.verify_a}</span>
            <span className="block">{tp.verify_b}</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] font-[number:var(--text-body-weight)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
            Confirma tu correo con el código de 6 dígitos que te hemos enviado.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:items-center lg:h-screen lg:overflow-y-auto lg:px-[var(--space-hero-right)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-form-stack)] lg:max-w-[var(--space-form-column-width)]"
          data-component-id="CMP-R002.C007-AUTH-VerifyCard"
        >
          <div className="flex flex-col items-center gap-[var(--space-title-gap)] text-center">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-primary)]"
              aria-hidden="true"
            >
              <Mail size={24} className="text-[var(--color-text-strong)]" aria-hidden="true" />
            </span>

            <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
              {texts.title}
            </h1>
            <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
              {texts.subtitleA}{' '}
              <span className="font-semibold text-[var(--color-text-strong)]">{email}</span>
              {texts.subtitleB}
            </p>
          </div>

          {errorMessage && <Alert tone="danger">{errorMessage}</Alert>}

          {successMessage && (
            <Alert tone="success" title={successMessage}>
              Revisa tu bandeja de entrada. Podrás volver a solicitarlo cuando termine el tiempo de
              espera.
            </Alert>
          )}

          {resendError && <Alert tone="danger">{resendError}</Alert>}

          {hintCode && (
            <Alert tone="info">
              Código de prueba: <span className="font-semibold">{hintCode}</span>
            </Alert>
          )}

          <div
            className="flex flex-col gap-[var(--space-form-stack)]"
            data-component-id="CMP-R002.C007-AUTH-VerifyForm"
            aria-busy={submitting || undefined}
          >
            <div className="flex justify-center">
              <OtpInput
                value={code}
                onChange={onCodeChange}
                onComplete={onSubmit}
                autoFocus
                invalid={Boolean(errorMessage)}
                disabled={submitting}
              />
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              eventId="auth.register.verify_email"
              loading={submitting}
              disabled={code.length !== 6}
              onClick={onSubmit}
              className={buttonPrimaryClassName}
            >
              {submitting ? texts.submitLoading : texts.submit}
            </Button>

            <div className="flex flex-col items-center gap-[var(--space-checkbox-row)]">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                eventId="auth.register.resend_code"
                disabled={cooldownSeconds > 0 || resending}
                onClick={onResend}
                className={buttonGhostClassName}
              >
                {cooldownSeconds > 0 ? texts.resendCooldown(cooldownSeconds) : texts.resend}
              </Button>
              <Text
                as="p"
                className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)]"
              >
                <Link
                  href={ROUTES.auth.signUp()}
                  onClick={onChangeEmail}
                  className="text-[var(--color-text-muted)] underline-offset-4 hover:text-[var(--color-text-strong)] hover:underline"
                  data-component-id="CMP-R002.C007-AUTH-ChangeEmail-bottom"
                >
                  {texts.changeEmail}
                </Link>
              </Text>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
