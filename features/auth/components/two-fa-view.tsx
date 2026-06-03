'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Responsive mobile-first.
// Consume var(--brand-v2-*). Mismo patron que login/register/recovery views.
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

export function TwoFaView(props: TwoFaViewProps) {
  const { code, errorTitle, errorBody, attemptsLeft, loading, onCodeChange, onSubmit, onComplete } =
    props;

  const hasError = Boolean(errorTitle);

  return (
    <div
      data-brand="v2"
      data-page-id="PAGE-R01.C04-twofa-default"
      className="flex min-h-screen flex-col lg:grid lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--brand-v2-space-hero-stack)] bg-[var(--brand-v2-color-surface-hero-bg)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--brand-v2-space-hero-x)] lg:py-[var(--brand-v2-space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <BrandBadge tone="neutral" aria-label="TrainingView" />
          <Pill variant="solid" tone="primary">
            Seguridad
          </Pill>
        </div>

        <div className="flex flex-col gap-[var(--brand-v2-space-hero-stack)]">
          <p className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-display-hero-size-mobile)] font-[number:var(--brand-v2-text-display-hero-weight)] italic leading-[var(--brand-v2-text-display-hero-line-height-mobile)] tracking-[var(--brand-v2-text-display-hero-letter-spacing-mobile)] text-[var(--brand-v2-color-text-primary)] lg:text-[length:var(--brand-v2-text-display-hero-size)] lg:leading-[var(--brand-v2-text-display-hero-line-height)] lg:tracking-[var(--brand-v2-text-display-hero-letter-spacing)]">
            <span className="block">Verifica</span>
            <span className="block">tu código.</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] font-[number:var(--brand-v2-text-body-weight)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
            Introduce el código de 6 dígitos de tu app de autenticación.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--brand-v2-color-surface-page)] px-[var(--brand-v2-space-mobile-x)] py-[var(--brand-v2-space-mobile-y)] lg:items-center lg:p-[var(--brand-v2-space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--brand-v2-space-form-stack)] lg:max-w-[var(--brand-v2-space-form-column-width)]"
          data-component-id="CMP-R01.C04-AUTH-TwoFaCard"
        >
          <header className="flex flex-col gap-[var(--brand-v2-space-title-gap)]">
            <h1 className="font-[family-name:var(--brand-v2-font-family-display)] text-[length:var(--brand-v2-text-title-h1-size)] font-[number:var(--brand-v2-text-title-h1-weight)] leading-[var(--brand-v2-text-title-h1-line-height)] text-[var(--brand-v2-color-text-primary)]">
              Verificación en dos pasos
            </h1>
            <p className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-size)] leading-[var(--brand-v2-text-body-line-height)] text-[var(--brand-v2-color-text-secondary)]">
              Introduce el código de tu app de autenticación.
            </p>
          </header>

          <div
            className="flex flex-col gap-[var(--brand-v2-space-form-stack)]"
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

            <div className="flex flex-col items-center gap-[var(--brand-v2-space-title-gap)]">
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
                className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)]"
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
              className={buttonV2PrimaryClassName}
            >
              Verificar código
            </Button>

            <div className="flex flex-col gap-1 text-center">
              <Link
                href={ROUTES.auth.login.twoFa.recovery()}
                className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] font-semibold text-[var(--brand-v2-color-text-primary)] underline-offset-4 hover:underline"
              >
                Usar código de recuperación
              </Link>
              <Link
                href={ROUTES.auth.login()}
                className="font-[family-name:var(--brand-v2-font-family-body)] text-[length:var(--brand-v2-text-body-hint-size)] text-[var(--brand-v2-color-text-secondary)] hover:text-[var(--brand-v2-color-text-primary)]"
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
