'use client';
// Diseño base: Figma 9397:42 (Google · Redirección — mismo layout para los 4
// providers). View interstitial puro consumido inline por login-container y
// register-container (mismo patrón que sso-callback-view: props inline, sin
// marcador figma-frame ni container propio, porque no es una pantalla ruteada).
//
// SsoRedirectView — interstitial puro mostrado entre el click en un botón
// social (OAuthRow de login/register) y la salida hacia el proveedor OAuth.
//
// Split-hero branding v2 fiel a Figma: panel izq con pill CONECTANDO +
// titular "VAMOS / A / {PROVIDER}." + accent + caption; panel der con
// estado spinner "Conectando con {Provider}", nota de seguridad (dominio
// del proveedor + "TrainingView nunca verá tu contraseña") y footer OAuth.
//
// NO importa de api/ (regla B8). El provider llega por props desde el
// container (login-container / register-container).

import { Link } from '@/lib/i18n/link';
import { Loader2, Zap } from 'lucide-react';

import { AccentLine, BrandLockup, Pill, Text } from '@/shared/ui';

export type SsoRedirectProvider = 'google' | 'apple' | 'microsoft' | 'facebook';

const PROVIDER_META: Record<SsoRedirectProvider, { name: string; domain: string }> = {
  google: { name: 'Google', domain: 'accounts.google.com' },
  apple: { name: 'Apple', domain: 'appleid.apple.com' },
  microsoft: { name: 'Microsoft', domain: 'login.microsoftonline.com' },
  facebook: { name: 'Facebook', domain: 'www.facebook.com' },
};

export interface SsoRedirectViewProps {
  provider: SsoRedirectProvider;
}

export function SsoRedirectView({ provider }: SsoRedirectViewProps) {
  const { name, domain } = PROVIDER_META[provider];

  return (
    <div
      data-page-id="PAGE-R002.C010-sso-redirect"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:grid-cols-2 lg:bg-transparent"
    >
      {/* HERO — panel izq de marca (fondo inset, sin foto, como Figma 9397:42) */}
      <aside
        className="relative z-10 flex flex-col gap-[var(--space-hero-stack)] overflow-hidden bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--color-surface-inset)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-AUTH-v2-Hero"
      >
        <Link
          href="/"
          aria-label="TrainingView, ir a inicio"
          className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
        >
          <BrandLockup />
        </Link>

        {/* Pill + titular + accent — solo desktop (como login). */}
        <div className="relative z-10 hidden flex-col gap-[var(--space-hero-stack)] lg:flex">
          <Pill variant="solid" tone="primary" className="self-start">
            Conectando
          </Pill>
          <p className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] uppercase italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block">Vamos</span>
            <span className="block">a</span>
            <span className="block text-[color:var(--color-primary)]">{name}.</span>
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
            Optimización de alto rendimiento
          </Text>
        </div>
      </aside>

      {/* CONTENIDO — panel der: redirección en curso */}
      <section
        className="relative z-10 flex flex-1 flex-col bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:bg-[var(--color-surface)] lg:p-[var(--space-hero-right)]"
        data-component-id="CMP-R002.C010-AUTH-SsoRedirectCard"
      >
        <div className="flex flex-1 flex-col items-center justify-center">
          <div
            className="flex w-full flex-col items-center gap-[var(--space-form-stack)] text-center lg:max-w-[var(--space-form-column-width)]"
            role="status"
            aria-live="polite"
          >
            <div className="flex flex-col gap-[var(--space-title-gap)]">
              <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
                Conectando con {name}
              </h1>
              <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
                Te llevamos a {domain} para que autorices el acceso. TrainingView nunca verá tu
                contraseña.
              </p>
            </div>

            <div className="flex items-center gap-[var(--space-checkbox-row)]">
              <Loader2
                className="h-[var(--size-icon-md)] w-[var(--size-icon-md)] animate-spin text-[var(--color-text-muted)]"
                aria-hidden="true"
              />
              <span className="font-[family-name:var(--font-body)] text-[length:var(--text-input-value-size)] font-[number:var(--text-button-label-weight)] text-[var(--color-text-strong)]">
                Saliendo hacia {name}…
              </span>
            </div>

            {/* Barra de progreso (arranque ~40%, como el frame de redirección) */}
            <div className="h-2 w-full overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)]">
              <div className="h-full w-2/5 animate-pulse rounded-[var(--radius-pill)] bg-[var(--color-primary)]" />
            </div>
          </div>
        </div>

        <div className="mt-[var(--space-form-stack)] flex flex-col items-center justify-between gap-[var(--space-progress-hint)] sm:flex-row">
          <Text
            as="span"
            className="font-[family-name:var(--font-body)] text-[length:var(--text-caption-wide-size)] text-[var(--color-text-faint)]"
          >
            OAuth 2.0 · cifrado TLS
          </Text>
          <Text
            as="span"
            className="font-[family-name:var(--font-display)] text-[length:var(--text-caption-wide-size)] font-[number:var(--text-caption-wide-weight)] uppercase tracking-[var(--text-caption-wide-letter-spacing)] text-[var(--color-text-faint)]"
          >
            Privacidad · Términos · Soporte
          </Text>
        </div>
      </section>
    </div>
  );
}
