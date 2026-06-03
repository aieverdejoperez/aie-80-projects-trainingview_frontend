'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Responsive mobile-first.
// Consume var(--brand-v2-*). Mismo patron que login/register/recovery/2fa/magic-link.
//
// RegisterVerifyView — visual puro del paso 2 del wizard registro
// (verificación email con OTP 6 dígitos + resend cooldown).
//
// El view incluye su propio shell v2 (split-hero responsive). Container ya NO
// debe envolver con AuthSplitShell. NO importa `api/` (regla B8).
//
// Parte de TV-178 (split inicial) + branding v2 (2026-06-02).

import { Link } from '@/lib/i18n/link';
import { Mail } from 'lucide-react';

import { AccentLine, Alert, BrandBadge, Button, OtpInput, Pill, Text } from '@/shared/ui';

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
  'hover:bg-[var(--brand-v2-color-primary)] hover:opacity-95',
  'data-[loading]:opacity-[var(--brand-v2-opacity-button-loading)]',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

const buttonV2GhostClassName = [
  'h-auto',
  'rounded-[var(--brand-v2-radius-pill)]',
  'bg-transparent',
  'text-[var(--brand-v2-color-text-primary)]',
  'px-[var(--brand-v2-space-input-px)] py-[var(--brand-v2-space-input-py)]',
  'font-[family-name:var(--brand-v2-font-family-body)]',
  'font-[number:var(--brand-v2-text-button-label-weight)]',
  'text-[length:var(--brand-v2-text-body-hint-size)]',
  'shadow-none',
  'border-0',
  'hover:bg-[var(--brand-v2-color-surface-muted)]',
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

export function RegisterVerifyView(props: RegisterVerifyViewProps) {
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
      data-brand="v2"
      data-page-id="PAGE-R002.C007-register-verify"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <BrandBadge tone="neutral" aria-label="TrainingView" />
          <Pill variant="solid" tone="primary">
            Verificación
          </Pill>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Revisa</span>
            <span className="block">tu email.</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Confirma tu correo con el código de 6 dígitos que te hemos enviado.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R002.C007-AUTH-VerifyCard"
        >
          <div className="flex flex-col items-center gap-[var(--brand-v2-space-title-gap)] text-center">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-[var(--brand-v2-radius-pill)] bg-[var(--brand-v2-color-primary)]"
              aria-hidden="true"
            >
              <Mail
                size={24}
                className="text-[var(--brand-v2-color-text-primary)]"
                aria-hidden="true"
              />
            </span>

            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              {texts.title}
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              {texts.subtitleA}{' '}
              <span className="font-semibold text-[var(--brand-v2-color-text-primary)]">
                {email}
              </span>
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
            className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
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
              className={buttonV2PrimaryClassName}
            >
              {submitting ? texts.submitLoading : texts.submit}
            </Button>

            <div className="flex flex-col items-center gap-[var(--brand-v2-space-checkbox-row)]">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                eventId="auth.register.resend_code"
                disabled={cooldownSeconds > 0 || resending}
                onClick={onResend}
                className={buttonV2GhostClassName}
              >
                {cooldownSeconds > 0 ? texts.resendCooldown(cooldownSeconds) : texts.resend}
              </Button>
              <Text
                as="p"
                className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)]"
              >
                <Link
                  href={ROUTES.auth.signUp()}
                  onClick={onChangeEmail}
                  className="text-[var(--brand-v2-color-text-secondary)] underline-offset-4 hover:text-[var(--brand-v2-color-text-primary)] hover:underline"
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
