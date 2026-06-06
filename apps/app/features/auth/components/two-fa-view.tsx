'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Responsive mobile-first.
// Consume var(--*). Mismo patron que login/register/recovery views.
//
// TwoFaView — visual puro del formulario 2FA TOTP.
//
// Recibe valores + handlers desde `two-fa-container.tsx`. NO importa `api/`
// (regla B8). Headline "Verifica tu codigo" (Figma 9407:121).
//
// Layout responsive (un solo CSS): mobile stack vertical, lg split-hero 50/50.
//
// Parte de TV-170 (split inicial) + branding v2 (2026-06-02).

import { Link } from '@/lib/i18n/link';

import { AccentLine, Alert, BrandBadge, Button, OtpInput, Pill, Text } from '@/shared/ui';

export interface TwoFaViewProps {
  code: string;
  errorTitle?: string;
  errorBody?: string;
  attemptsLeft: number | null;
  loading: boolean;
  onCodeChange: (value: string) => void;
  onSubmit: () => void;
  onComplete?: (value: string) => void;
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

export function TwoFaView(props: TwoFaViewProps) {
  const { code, errorTitle, errorBody, attemptsLeft, loading, onCodeChange, onSubmit, onComplete } =
    props;

  const hasError = Boolean(errorTitle);

  return (
    <div
      data-page-id="PAGE-R01.C04-twofa-default"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--space-hero-stack)] bg-[var(--color-surface-inset)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--space-hero-stack)]">
          <BrandBadge tone="neutral" aria-label="TrainingView" />
          <Pill variant="solid" tone="primary">
            Seguridad
          </Pill>
        </div>

        <div className="flex flex-col gap-[var(--space-hero-stack)]">
          <p className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block">Verifica</span>
            <span className="block">tu código.</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] font-[number:var(--text-body-weight)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
            Introduce el código de 6 dígitos de tu app de autenticación.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:items-center lg:p-[var(--space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-form-stack)] lg:max-w-[var(--space-form-column-width)]"
          data-component-id="CMP-R01.C04-AUTH-TwoFaCard"
        >
          <header className="flex flex-col gap-[var(--space-title-gap)]">
            <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
              Verificación en dos pasos
            </h1>
            <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
              Introduce el código de tu app de autenticación.
            </p>
          </header>

          <div
            className="flex flex-col gap-[var(--space-form-stack)]"
            data-component-id="CMP-R01.C04-AUTH-TwoFaForm"
            aria-busy={loading || undefined}
          >
            {hasError && (
              <Alert tone="danger" title={errorTitle ?? 'Verificación fallida'}>
                {errorBody}
                {attemptsLeft !== null && attemptsLeft > 0 && (
                  <>
                    <br />
                    Te quedan {attemptsLeft} intentos antes del bloqueo.
                  </>
                )}
              </Alert>
            )}

            <div className="flex flex-col items-center gap-[var(--space-title-gap)]">
              <OtpInput
                value={code}
                onChange={onCodeChange}
                onComplete={onComplete}
                autoFocus
                invalid={hasError}
                disabled={loading}
                aria-describedby="otp-hint"
              />
              <Text
                id="otp-hint"
                as="span"
                className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)]"
              >
                Introduce el código de 6 dígitos de tu app de autenticación.
              </Text>
            </div>

            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              eventId="auth.2fa.verify"
              loading={loading}
              disabled={code.length !== 6}
              onClick={onSubmit}
              className={buttonPrimaryClassName}
            >
              Verificar código
            </Button>

            <div className="flex flex-col gap-1 text-center">
              <Link
                href={ROUTES.auth.login.twoFa.recovery()}
                className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
              >
                Usar código de recuperación
              </Link>
              <Link
                href={ROUTES.auth.login()}
                className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)]"
              >
                Cancelar
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
