// figma-frame: /auth/login/2fa
'use client';
// MIGRADO A BRANDING V2 + hero canónico AuthIconHero — fiel a Figma 14239:7820
// (R003.C020 · 2FA-Verify-Challenge-Input). 2026-06-10.
//
// TwoFaView — visual puro del reto 2FA TOTP. Recibe valores + handlers del
// container. NO importa `api/` (regla B8). Copy desde i18n (exemplar
// two-fa-recovery-view): consume useDict(TWO_FA_DICTIONARIES).totp.

// import type { TwoFaProps } from './two-fa-view-props';
import { TWO_FA_DICTIONARIES } from '@/lib/i18n/dictionaries/two-fa';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { Clipboard, Clock } from 'lucide-react';

import { Alert, Button, OtpInput, Text } from '@/shared/ui';

import { AuthIconHero } from './auth-icon-hero';
import { buttonPrimaryClassName } from './auth-styles';

export interface TwoFaViewProps {
  code: string;
  errorTitle?: string;
  errorBody?: string;
  attemptsLeft: number | null;
  loading: boolean;
  recoveryHref: string;
  /** Segundos restantes de validez del código (countdown "Código válido MM:SS"). */
  secondsLeft: number;
  onCodeChange: (value: string) => void;
  onSubmit: () => void;
  onComplete?: (value: string) => void;
  /** Pegar el código desde el portapapeles. */
  onPaste: () => void;
}

const ghostButtonClassName =
  'inline-flex flex-1 items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-transparent px-[var(--space-input-px)] py-[var(--space-input-py)] font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-text-strong)] transition-[background-color] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease)] hover:bg-[var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

function formatTime(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function TwoFaView(props: TwoFaViewProps) {
  const {
    code,
    errorTitle,
    errorBody,
    attemptsLeft,
    loading,
    recoveryHref,
    secondsLeft,
    onCodeChange,
    onSubmit,
    onComplete,
    onPaste,
  } = props;

  const t = useDict(TWO_FA_DICTIONARIES).totp;

  const hasError = Boolean(errorTitle);

  return (
    <div
      data-page-id="PAGE-R003.C020-twofa-challenge"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:h-screen lg:grid-cols-2 lg:bg-transparent"
    >
      <AuthIconHero headlineA={t.hero_headline_a} headlineB={t.hero_headline_b} />

      <section
        className="relative z-10 flex flex-1 flex-col items-center bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:bg-[var(--color-surface)] lg:h-screen lg:overflow-y-auto lg:px-[var(--space-hero-right)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div className="flex w-full flex-1 flex-col justify-center lg:max-w-[var(--space-form-column-width)]">
          <div
            className="flex w-full flex-col gap-[var(--space-form-stack)]"
            data-component-id="CMP-R003.C020-AUTH-TwoFaCard"
            aria-busy={loading || undefined}
          >
            <div className="flex flex-col gap-[var(--space-title-gap)]">
              <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
                {t.title}
              </h1>
              <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
                {t.subtitle}
              </p>
            </div>

            {hasError && (
              <Alert tone="danger" title={errorTitle ?? t.error_default_title}>
                {errorBody}
                {attemptsLeft !== null && attemptsLeft > 0 && (
                  <>
                    <br />
                    {t.attempts_left.replace('{count}', String(attemptsLeft))}
                  </>
                )}
              </Alert>
            )}

            <OtpInput
              value={code}
              onChange={onCodeChange}
              onComplete={onComplete}
              autoFocus
              invalid={hasError}
              disabled={loading}
              aria-describedby="otp-countdown"
            />

            {/* Countdown de validez del código (rojo, con reloj) */}
            <div
              id="otp-countdown"
              className="flex items-center justify-center gap-[var(--space-progress-hint)]"
            >
              <Clock
                className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)] text-[var(--color-danger)]"
                aria-hidden="true"
              />
              <Text
                as="span"
                className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-danger)]"
              >
                {t.countdown_label.replace('{time}', formatTime(secondsLeft))}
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

            {/* Acciones secundarias: pegar código + código de respaldo */}
            <div className="flex items-center gap-[var(--space-checkbox-row)]">
              <Button
                type="button"
                variant="ghost"
                eventId="auth.2fa.paste_code"
                onClick={onPaste}
                className={ghostButtonClassName}
              >
                <Clipboard
                  className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
                  aria-hidden="true"
                />
                {t.paste_code}
              </Button>
              <Link href={recoveryHref} className={ghostButtonClassName}>
                {t.recovery_link}
              </Link>
            </div>

            <Text
              as="p"
              className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-muted)]"
            >
              {t.security_note}
            </Text>
          </div>
        </div>

        {/* Footer — alineado con la columna de contenido (centrado en el panel). */}
        <div className="mt-[var(--space-form-stack)] flex w-full flex-col items-center justify-between gap-[var(--space-progress-hint)] sm:flex-row lg:max-w-[var(--space-form-column-width)]">
          <Text
            as="span"
            className="font-[family-name:var(--font-body)] text-[length:var(--text-caption-wide-size)] text-[var(--color-text-faint)]"
          >
            {t.footer_copyright}
          </Text>
          <Text
            as="span"
            className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
          >
            {t.footer_links}
          </Text>
        </div>
      </section>
    </div>
  );
}
