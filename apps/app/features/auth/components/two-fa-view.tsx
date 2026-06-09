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

import { tInterpolate } from '@/lib/i18n/dictionaries/auth';
import { TWO_FA_DICTIONARIES } from '@/lib/i18n/dictionaries/two-fa';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';

import { AccentLine, Alert, BrandLockup, Button, OtpInput, Pill, Text } from '@/shared/ui';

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

  const t = useDict(TWO_FA_DICTIONARIES).totp;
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
        {/* Logo SIEMPRE visible (también en móvil), igual que login. */}
        <Link
          href="/"
          aria-label={`${t.brand_label}, ir a inicio`}
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        {/* Pill + titular + accent + lead — SOLO desktop. En móvil se deja únicamente el
            logo (el hero recarga demasiado en pantallas pequeñas), igual que login. */}
        <div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">
          <Pill variant="solid" tone="primary" className="self-start">
            {t.pill}
          </Pill>
          <p className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block">{t.hero_headline_a}</span>
            <span className="block">{t.hero_headline_b}</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] font-[number:var(--text-body-weight)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
            {t.hero_subhead}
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
              {t.title}
            </h1>
            <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
              {t.subtitle}
            </p>
          </header>

          <div
            className="flex flex-col gap-[var(--space-form-stack)]"
            data-component-id="CMP-R01.C04-AUTH-TwoFaForm"
            aria-busy={loading || undefined}
          >
            {hasError && (
              <Alert tone="danger" title={errorTitle ?? t.error_default_title}>
                {errorBody}
                {attemptsLeft !== null && attemptsLeft > 0 && (
                  <>
                    <br />
                    {tInterpolate(t.attempts_left, { count: attemptsLeft })}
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
                {t.otp_hint}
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
              {t.submit}
            </Button>

            <div className="flex flex-col gap-1 text-center">
              <Link
                href={ROUTES.auth.login.twoFa.recovery()}
                className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] font-semibold text-[var(--color-text-strong)] underline-offset-4 hover:underline"
              >
                {t.use_recovery}
              </Link>
              <Link
                href={ROUTES.auth.login()}
                className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)]"
              >
                {t.cancel}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
