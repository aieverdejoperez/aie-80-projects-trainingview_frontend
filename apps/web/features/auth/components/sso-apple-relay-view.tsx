'use client';

// SsoAppleRelayView — pantalla exclusiva de Apple en el alta vía SSO.
// Base de diseño: Figma 9402:124 ("Apple · Ocultar Email" / private relay).
//
// Apple puede generar un email privado (relay) que reenvía a la bandeja real
// del usuario; TrainingView nunca ve el correo real. Esta pantalla deja al
// usuario confirmar (toggle) y continuar con el email oculto.
//
// View puro (regla B8): estado del toggle + handlers llegan por props desde
// register-sso-container. Copy de usuario vía useDict(SSO_DICTIONARIES).apple_relay
// (7 locales); {provider}/{domain} no aplican aquí.

import { SSO_DICTIONARIES } from '@/lib/i18n/dictionaries/sso';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ArrowRight, EyeOff, Zap } from 'lucide-react';

import { AccentLine, BrandLockup, Pill, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import { buttonPrimaryClassName } from './auth-styles';

export interface SsoAppleRelayViewProps {
  /** Email privado generado por Apple (relay), p.ej. alex_x7y9k@privaterelay.appleid.com */
  relayEmail: string;
  hideEmail: boolean;
  submitting: boolean;
  onToggle: (next: boolean) => void;
  onContinue: () => void;
}

const displayHeroClassName =
  'font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] uppercase italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]';

export function SsoAppleRelayView({
  relayEmail,
  hideEmail,
  submitting,
  onToggle,
  onContinue,
}: SsoAppleRelayViewProps) {
  const t = useDict(SSO_DICTIONARIES).apple_relay;

  return (
    <div
      data-page-id="PAGE-R002.C009-sso-apple-relay"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:h-screen lg:grid-cols-2 lg:bg-transparent"
    >
      {/* HERO — panel izq de marca */}
      <aside
        className="relative z-10 flex flex-col gap-[var(--space-hero-stack)] overflow-hidden bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:m-6 lg:justify-between lg:gap-0 lg:rounded-3xl lg:bg-[var(--color-surface-inset)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <Link
          href="/"
          aria-label={`${t.brand_label}, ir a inicio`}
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        <div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">
          <Pill variant="solid" tone="primary" className="self-start">
            {t.pill}
          </Pill>
          <p className={displayHeroClassName}>
            <span className="block">{t.hero_headline_a}</span>
            <span className="block">{t.hero_headline_b}</span>
            <span className="block text-[color:var(--color-primary)]">{t.hero_headline_c}</span>
          </p>
          <AccentLine orientation="horizontal" size="md" />
        </div>

        <div className="relative z-10 hidden items-center gap-[var(--space-checkbox-row)] lg:flex">
          <Zap
            aria-hidden="true"
            className="h-[var(--size-icon-md)] w-[var(--size-icon-md)] text-[var(--color-text-faint)]"
            fill="currentColor"
          />
          <Text
            as="span"
            className="font-[family-name:var(--text-caption-wide-font)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase leading-[var(--text-caption-wide-line-height)] tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
          >
            {t.hero_caption}
          </Text>
        </div>
      </aside>

      {/* CONTENIDO — panel der */}
      <section
        className="relative z-10 flex flex-1 flex-col bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:bg-[var(--color-surface)] lg:h-screen lg:overflow-y-auto lg:px-[var(--space-hero-right)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-R002.C009-AUTH-AppleRelayCard"
      >
        <div className="flex flex-1 flex-col items-center justify-center">
          <div className="flex w-full flex-col items-center gap-[var(--space-form-stack)] text-center lg:max-w-[var(--space-form-column-width)]">
            <div className="flex flex-col gap-[var(--space-title-gap)]">
              <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
                {t.title}
              </h1>
              <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
                {t.subtitle}
              </p>
            </div>

            {/* Toggle "Ocultar mi email" en callout lima */}
            <div className="flex w-full items-center gap-[var(--space-checkbox-row)] rounded-[var(--radius-lg)] border-[1.5px] border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-[var(--space-input-px)] py-[var(--space-input-py)] text-left">
              <EyeOff
                className="h-[var(--size-icon-md)] w-[var(--size-icon-md)] shrink-0 text-[var(--color-text-strong)]"
                aria-hidden="true"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-[family-name:var(--font-body)] text-[length:var(--text-checkbox-label-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-text-strong)]">
                  {t.toggle_label}
                </span>
                <span className="font-[family-name:var(--font-body)] text-[length:var(--text-input-helper-error-size)] text-[var(--color-text-muted)]">
                  {t.toggle_hint}
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={hideEmail}
                aria-label={t.toggle_label}
                onClick={() => onToggle(!hideEmail)}
                className={cn(
                  'relative inline-flex h-7 w-12 shrink-0 items-center rounded-[var(--radius-pill)] transition-[background-color] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease)]',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                  hideEmail ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-surface-muted)]',
                )}
                data-component-id="CMP-R002.C009-AUTH-AppleRelayToggle"
              >
                <span
                  className={cn(
                    'inline-block h-5 w-5 rounded-[var(--radius-pill)] bg-[var(--color-text-strong)] transition-transform duration-[var(--motion-duration-fast)] ease-[var(--motion-ease)]',
                    hideEmail ? 'translate-x-6' : 'translate-x-1',
                  )}
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Email relay generado (solo lectura) */}
            <div
              className="flex h-[var(--size-input-height)] w-full items-center overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] px-[var(--space-input-px)] text-left"
              data-component-id="CMP-R002.C009-AUTH-AppleRelayEmail"
            >
              <span className="truncate font-[family-name:var(--font-body)] text-[length:var(--text-input-value-size)] text-[var(--color-text-muted)]">
                {hideEmail ? relayEmail : t.real_email_notice}
              </span>
            </div>

            <button
              type="button"
              onClick={onContinue}
              disabled={submitting}
              className={cn(
                'inline-flex w-full items-center justify-center gap-2',
                buttonPrimaryClassName,
                'disabled:cursor-not-allowed disabled:opacity-70',
              )}
              data-component-id="CMP-R002.C009-AUTH-AppleRelayContinue"
            >
              {hideEmail ? t.continue_hidden : t.continue_real}
              <ArrowRight
                className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)]"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <div className="mt-[var(--space-form-stack)] flex flex-col items-center justify-between gap-[var(--space-progress-hint)] sm:flex-row">
          <Text
            as="span"
            className="font-[family-name:var(--font-body)] text-[length:var(--text-caption-wide-size)] text-[var(--color-text-faint)]"
          >
            {t.footer_security}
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
