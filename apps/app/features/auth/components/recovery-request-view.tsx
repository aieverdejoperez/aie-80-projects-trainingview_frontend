'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-01. Responsive mobile-first.
// Consume var(--*). Mismo patron que login-view + register-view.
//
// RecoveryRequestView — visual puro de /recovery (paso 1: pedir email).
// Mantiene contrato de props original (TV-548).
//
// Layout responsive (un solo CSS): mobile stack vertical, lg split-hero 50/50.
// Hero headline "Recupera tu acceso" (Figma 9405:172).

import { Link } from '@/lib/i18n/link';

import { AccentLine, Alert, BrandBadge, Button, Input, Label, Pill, Text } from '@/shared/ui';

export interface RecoveryRequestViewProps {
  email: string;
  emailError?: string;
  serverError?: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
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
  'hover:bg-[var(--color-primary)] hover:opacity-95',
  'data-[loading]:opacity-[var(--opacity-button-loading)]',
].join(' ');

const labelUppercaseClassName = [
  'font-[family-name:var(--font-display)]',
  'text-[length:var(--text-input-label-size)]',
  'font-[number:var(--text-input-label-weight)]',
  'uppercase tracking-wide',
  'text-[var(--color-text-strong)]',
].join(' ');

export function RecoveryRequestView(props: RecoveryRequestViewProps) {
  const { email, emailError, serverError, loading, onEmailChange, onSubmit } = props;

  return (
    <div
      data-page-id="PAGE-R01.C16-recovery-request"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--space-hero-stack)] bg-[var(--color-surface-inset)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--space-hero-stack)]">
          <BrandBadge tone="neutral" aria-label="TrainingView" />
          <Pill variant="solid" tone="primary">
            Performance
          </Pill>
        </div>

        <div className="flex flex-col gap-[var(--space-hero-stack)]">
          <p className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block">Recupera</span>
            <span className="block">tu acceso.</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] font-[number:var(--text-body-weight)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
            Te enviamos una contraseña temporal por email para que puedas restablecerla.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:items-center lg:p-[var(--space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-form-stack)] lg:max-w-[var(--space-form-column-width)]"
          data-component-id="CMP-R01.C16-AUTH-RecoveryRequestCard"
        >
          <header className="flex flex-col gap-[var(--space-title-gap)]">
            <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
              Recuperar contraseña
            </h1>
            <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
              Te enviaremos una contraseña temporal por email para que puedas cambiarla.
            </p>
          </header>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
            className="flex flex-col gap-[var(--space-form-stack)]"
            noValidate
            aria-busy={loading || undefined}
          >
            {serverError && (
              <Alert tone="danger" title="No hemos podido enviar el correo">
                {serverError}
              </Alert>
            )}

            <div className="flex flex-col gap-[var(--space-input-stack)]">
              <Label htmlFor="recovery-email" className={labelUppercaseClassName}>
                Email
              </Label>
              <Input
                id="recovery-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                invalid={Boolean(emailError)}
                className={`${inputClassName} ${emailError ? inputErrorClassName : ''}`.trim()}
                aria-describedby={emailError ? 'recovery-email-error' : 'recovery-email-hint'}
              />
              {emailError ? (
                <span
                  id="recovery-email-error"
                  role="alert"
                  className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]"
                >
                  {emailError}
                </span>
              ) : (
                <span
                  id="recovery-email-hint"
                  className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-muted)]"
                >
                  Te enviaremos una contraseña temporal para validar el cambio.
                </span>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              eventId="auth.password.recovery"
              loading={loading}
              className={buttonPrimaryClassName}
            >
              Enviar contraseña temporal
            </Button>

            <Text
              as="p"
              className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)]"
            >
              <Link
                href={ROUTES.auth.login()}
                className="font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
              >
                ← Volver a iniciar sesión
              </Link>
            </Text>
          </form>
        </div>
      </section>
    </div>
  );
}
