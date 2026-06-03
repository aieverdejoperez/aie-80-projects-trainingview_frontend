'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-01. Responsive mobile-first.
// Consume var(--brand-v2-*). Mismo patron que login-view + register-view.
//
// RecoveryConfirmView — visual puro de /recovery/confirm (paso 2: nueva contraseña).
// Mantiene contrato de props original (TV-548).
//
// Layout responsive (un solo CSS): mobile stack vertical, lg split-hero 50/50.

import { Link } from '@/lib/i18n/link';

import { AccentLine, Alert, BrandBadge, Button, Input, Label, Pill, Text } from '@/shared/ui';

export interface RecoveryConfirmViewProps {
  email: string;
  temporaryPassword: string;
  newPassword: string;
  newPasswordConfirm: string;
  emailError?: string;
  temporaryPasswordError?: string;
  newPasswordError?: string;
  newPasswordConfirmError?: string;
  serverError?: { title: string; body: string };
  loading: boolean;
  onEmailChange: (value: string) => void;
  onTemporaryPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onNewPasswordConfirmChange: (value: string) => void;
  onSubmit: () => void;
}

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
  'hover:bg-[var(--brand-v2-color-primary)] hover:opacity-95',
  'data-[loading]:opacity-[var(--brand-v2-opacity-button-loading)]',
].join(' ');

const labelV2UppercaseClassName = [
  'font-[family-name:var(--brand-v2-font-family-display)]',
  'text-[length:var(--brand-v2-text-input-label-size)]',
  'font-[number:var(--brand-v2-text-input-label-weight)]',
  'uppercase tracking-wide',
  'text-[var(--brand-v2-color-text-primary)]',
].join(' ');

const inlineErrorClassName =
  'font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-danger-text)]';

const inlineHintClassName =
  'font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-input-helper-error-size)] text-[var(--brand-v2-color-text-secondary)]';

export function RecoveryConfirmView(props: RecoveryConfirmViewProps) {
  const {
    email,
    temporaryPassword,
    newPassword,
    newPasswordConfirm,
    emailError,
    temporaryPasswordError,
    newPasswordError,
    newPasswordConfirmError,
    serverError,
    loading,
    onEmailChange,
    onTemporaryPasswordChange,
    onNewPasswordChange,
    onNewPasswordConfirmChange,
    onSubmit,
  } = props;

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R01.C17-recovery-confirm"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <BrandBadge tone="neutral" aria-label="TrainingView" />
          <Pill variant="solid" tone="primary">
            Performance
          </Pill>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Nueva</span>
            <span className="block">contraseña.</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Introduce la contraseña temporal que te hemos enviado y elige una nueva.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R01.C17-AUTH-RecoveryConfirmCard"
        >
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Establecer nueva contraseña
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              Introduce la contraseña temporal que te hemos enviado y elige una nueva.
            </p>
          </header>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
            className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
            noValidate
            aria-busy={loading || undefined}
          >
            {serverError && (
              <Alert tone="danger" title={serverError.title}>
                {serverError.body}
              </Alert>
            )}

            {/* EMAIL */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="recovery-confirm-email" className={labelV2UppercaseClassName}>
                Email
              </Label>
              <Input
                id="recovery-confirm-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                invalid={Boolean(emailError)}
                className={`${inputV2ClassName} ${emailError ? inputV2ErrorClassName : ''}`.trim()}
                aria-describedby={emailError ? 'recovery-confirm-email-error' : undefined}
              />
              {emailError && (
                <span
                  id="recovery-confirm-email-error"
                  role="alert"
                  className={inlineErrorClassName}
                >
                  {emailError}
                </span>
              )}
            </div>

            {/* TEMPORARY PASSWORD */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="recovery-confirm-temp" className={labelV2UppercaseClassName}>
                Contraseña temporal
              </Label>
              <Input
                id="recovery-confirm-temp"
                name="temporary_password"
                type="password"
                autoComplete="one-time-code"
                required
                value={temporaryPassword}
                onChange={(event) => onTemporaryPasswordChange(event.target.value)}
                invalid={Boolean(temporaryPasswordError)}
                className={`${inputV2ClassName} ${temporaryPasswordError ? inputV2ErrorClassName : ''}`.trim()}
                aria-describedby={
                  temporaryPasswordError
                    ? 'recovery-confirm-temp-error'
                    : 'recovery-confirm-temp-hint'
                }
              />
              {temporaryPasswordError ? (
                <span
                  id="recovery-confirm-temp-error"
                  role="alert"
                  className={inlineErrorClassName}
                >
                  {temporaryPasswordError}
                </span>
              ) : (
                <span id="recovery-confirm-temp-hint" className={inlineHintClassName}>
                  Es la clave que te hemos enviado por email.
                </span>
              )}
            </div>

            {/* NEW PASSWORD */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="recovery-confirm-new" className={labelV2UppercaseClassName}>
                Nueva contraseña
              </Label>
              <Input
                id="recovery-confirm-new"
                name="new_password"
                type="password"
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(event) => onNewPasswordChange(event.target.value)}
                invalid={Boolean(newPasswordError)}
                className={`${inputV2ClassName} ${newPasswordError ? inputV2ErrorClassName : ''}`.trim()}
                aria-describedby={
                  newPasswordError ? 'recovery-confirm-new-error' : 'recovery-confirm-new-hint'
                }
              />
              {newPasswordError ? (
                <span id="recovery-confirm-new-error" role="alert" className={inlineErrorClassName}>
                  {newPasswordError}
                </span>
              ) : (
                <span id="recovery-confirm-new-hint" className={inlineHintClassName}>
                  Mínimo 8 caracteres.
                </span>
              )}
            </div>

            <Text size="xs" tone="muted">
              Fortaleza actual:{' '}
              <span className="font-semibold text-[var(--brand-v2-color-text-primary)]">
                {newPassword.length}
              </span>{' '}
              caracteres
            </Text>

            {/* NEW PASSWORD CONFIRM */}
            <div className="flex flex-col gap-[var(--brand-v2-space-input-stack)]">
              <Label htmlFor="recovery-confirm-confirm" className={labelV2UppercaseClassName}>
                Confirma la contraseña
              </Label>
              <Input
                id="recovery-confirm-confirm"
                name="new_password_confirm"
                type="password"
                autoComplete="new-password"
                required
                value={newPasswordConfirm}
                onChange={(event) => onNewPasswordConfirmChange(event.target.value)}
                invalid={Boolean(newPasswordConfirmError)}
                className={`${inputV2ClassName} ${newPasswordConfirmError ? inputV2ErrorClassName : ''}`.trim()}
                aria-describedby={
                  newPasswordConfirmError ? 'recovery-confirm-confirm-error' : undefined
                }
              />
              {newPasswordConfirmError && (
                <span
                  id="recovery-confirm-confirm-error"
                  role="alert"
                  className={inlineErrorClassName}
                >
                  {newPasswordConfirmError}
                </span>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              eventId="auth.password.change"
              loading={loading}
              className={buttonV2PrimaryClassName}
            >
              Cambiar contraseña
            </Button>

            <Text
              as="p"
              className="text-center font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]"
            >
              <Link
                href={ROUTES.auth.recovery()}
                className="font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
              >
                ← Volver
              </Link>
            </Text>
          </form>
        </div>
      </section>
    </div>
  );
}
