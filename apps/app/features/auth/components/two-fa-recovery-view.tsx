'use client';

import { ROUTES } from '@/lib/routes/gen';
// MIGRADO A BRANDING V2 — 2026-06-02. Responsive mobile-first.
// Consume var(--*). Mismo patron que login/register/recovery/2fa views.
//
// TwoFaRecoveryView — visual puro del flujo /login/2fa/recovery.
//
// Form para introducir un código de respaldo (single-use) cuando el usuario no
// tiene acceso al autenticador TOTP. Recibe valores + handlers desde el container.
// NO importa `api/` (regla B8).
//
// Parte de TV-172 (split inicial) + branding v2 (2026-06-02).

import { Link } from '@/lib/i18n/link';

import { AccentLine, Alert, BrandBadge, Button, Input, Label, Pill, Text } from '@/shared/ui';

export interface TwoFaRecoveryViewProps {
  code: string;
  codeError?: string;
  serverError?: { title: string; body: string };
  loading: boolean;
  onCodeChange: (value: string) => void;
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
  'tracking-widest uppercase',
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
  'disabled:opacity-50 disabled:cursor-not-allowed',
].join(' ');

const labelUppercaseClassName = [
  'font-[family-name:var(--font-display)]',
  'text-[length:var(--text-input-label-size)]',
  'font-[number:var(--text-input-label-weight)]',
  'uppercase tracking-wide',
  'text-[var(--color-text-strong)]',
].join(' ');

export function TwoFaRecoveryView(props: TwoFaRecoveryViewProps) {
  const { code, codeError, serverError, loading, onCodeChange, onSubmit } = props;

  return (
    <div
      data-page-id="PAGE-R01.C04-twofa-recovery"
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
            <span className="block">Código de</span>
            <span className="block">respaldo.</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] font-[number:var(--text-body-weight)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
            Usa uno de los códigos que guardaste al activar 2FA. Cada uno es de un solo uso.
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:items-center lg:p-[var(--space-hero-right)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-form-stack)] lg:max-w-[var(--space-form-column-width)]"
          data-component-id="CMP-R01.C04-AUTH-TwoFaRecoveryCard"
        >
          <header className="flex flex-col gap-[var(--space-title-gap)]">
            <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
              Código de recuperación
            </h1>
            <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
              Usa uno de los códigos de respaldo que guardaste al activar la verificación en dos
              pasos. Cada código es de un solo uso.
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
            data-component-id="CMP-R01.C04-AUTH-TwoFaRecoveryForm"
          >
            {serverError && (
              <Alert tone="danger" title={serverError.title}>
                {serverError.body}
              </Alert>
            )}

            <div className="flex flex-col gap-[var(--space-input-stack)]">
              <Label htmlFor="twofa-recovery-code" className={labelUppercaseClassName}>
                Código de respaldo
              </Label>
              <Input
                id="twofa-recovery-code"
                name="recovery_code"
                autoComplete="one-time-code"
                autoCapitalize="characters"
                required
                value={code}
                onChange={(event) => onCodeChange(event.target.value)}
                invalid={Boolean(codeError)}
                className={`${inputClassName} ${codeError ? inputErrorClassName : ''}`.trim()}
                aria-describedby={
                  codeError ? 'twofa-recovery-code-error' : 'twofa-recovery-code-hint'
                }
              />
              {codeError ? (
                <span
                  id="twofa-recovery-code-error"
                  role="alert"
                  className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-danger-strong)]"
                >
                  {codeError}
                </span>
              ) : (
                <span
                  id="twofa-recovery-code-hint"
                  className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-muted)]"
                >
                  Suele tener 8 o más caracteres alfanuméricos.
                </span>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              eventId="auth.2fa.recovery"
              loading={loading}
              disabled={code.length < 8}
              className={buttonPrimaryClassName}
            >
              Verificar código
            </Button>

            <Text
              as="p"
              className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)]"
            >
              ¿No encuentras tus códigos? Contacta con soporte para restablecer el acceso.
            </Text>

            <Text
              as="p"
              className="text-center font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)]"
            >
              <Link
                href={ROUTES.auth.login.twoFa()}
                className="font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
              >
                ← Volver al código del autenticador
              </Link>
            </Text>
          </form>
        </div>
      </section>
    </div>
  );
}
