'use client';

// figma-frame: PAGE-R002.C004-login-magic-link-verify
// MagicLinkVerifyView — visual puro del callback del magic-link de LOGIN
// (TV-131/TV-512). Dos fases: verifying (spinner "Te estamos identificando…")
// y error (token inválido/caducado + CTA para pedir otro). En éxito el container
// redirige a /home, así que el view no tiene fase "valid".
//
// View = presentación pura (props in / eventos out). NO importa de api/ (guard B8).
// Mismo lenguaje visual que recovery-verify-view (split-hero responsive, solo tokens).

import { MAGIC_LINK_DICTIONARIES } from '@/lib/i18n/dictionaries/magic-link';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';

import { AccentLine, Alert, BrandLockup, Button, Pill, Spinner, Text } from '@/shared/ui';

import type { MagicLinkVerifyViewProps } from './magic-link-verify-view-props';

const ctaPrimaryClassName = [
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
].join(' ');

export function MagicLinkVerifyView(props: MagicLinkVerifyViewProps) {
  const { phase, onResendClick } = props;
  const t = useDict(MAGIC_LINK_DICTIONARIES);

  return (
    <div
      data-page-id="PAGE-R002.C004-login-magic-link-verify"
      className="flex min-h-screen flex-col lg:grid lg:h-screen lg:grid-cols-2"
    >
      <aside
        className="relative flex flex-col gap-[var(--space-hero-stack)] bg-[var(--color-surface-inset)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:justify-between lg:gap-0 lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        {/* Logo arriba, SOLO y como hijo directo del panel — markup idéntico a login. */}
        <Link
          href="/"
          aria-label={t.brand_aria}
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        {/* Pill + titular + accent + lead — SOLO desktop. En móvil se deja únicamente el
            logo (el hero recarga demasiado en pantallas pequeñas), igual que login. */}
        <div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">
          <Pill variant="solid" tone="primary" className="w-fit">
            Verificación
          </Pill>
          <p className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block">{t.verify.hero_headline_a}</span>
            <span className="block">{t.verify.hero_headline_b}</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
          <p className="max-w-[420px] font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] font-[number:var(--text-body-weight)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
            {t.verify.hero_lead}
          </p>
        </div>
      </aside>

      <section
        className="flex flex-1 items-start justify-center bg-[var(--color-surface)] px-[var(--space-mobile-x)] py-[var(--space-mobile-y)] lg:items-center lg:h-screen lg:overflow-y-auto lg:px-[var(--space-hero-right)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-FormPanel"
      >
        <div
          className="flex w-full flex-col gap-[var(--space-form-stack)] lg:max-w-[var(--space-form-column-width)]"
          data-component-id="CMP-R002.C004-AUTH-MagicLinkVerifyCard"
        >
          {phase === 'verifying' && (
            <div
              aria-live="polite"
              className="flex flex-col items-center gap-[var(--space-title-gap)] py-[var(--space-hero-stack)] text-center"
            >
              <Spinner />
              <Text
                as="p"
                className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] text-[var(--color-text-muted)]"
              >
                {t.verify.verifying_title}
              </Text>
            </div>
          )}

          {phase === 'error' && (
            <div className="flex flex-col gap-[var(--space-form-stack)]">
              <header className="flex flex-col gap-[var(--space-title-gap)]">
                <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
                  {t.verify.error_title}
                </h1>
              </header>
              <Alert tone="danger" title={t.verify.error_title}>
                {t.verify.error_body}
              </Alert>
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                eventId="auth.magic_link.verify"
                data-component-id="CMP-R002.C004-AUTH-RequestNewLink"
                onClick={onResendClick}
                className={ctaPrimaryClassName}
              >
                {t.verify.resend_cta}
              </Button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
