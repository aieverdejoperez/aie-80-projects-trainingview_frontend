'use client';
import { RefreshCw } from 'lucide-react';

import { SSO_DICTIONARIES } from '@/lib/i18n/dictionaries/sso';
import { useDict } from '@/lib/i18n/provider';

import { Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';

import { AuthIconHero } from './auth-icon-hero';
import { buttonSecondaryClassName } from './auth-styles';
import { ProviderGlyph } from './provider-glyph';

export type SsoRedirectProvider = 'google' | 'apple' | 'microsoft' | 'facebook';

const PROVIDER_META: Record<SsoRedirectProvider, { name: string; domain: string }> = {
  google: { name: 'Google', domain: 'accounts.google.com' },
  apple: { name: 'Apple', domain: 'appleid.apple.com' },
  microsoft: { name: 'Microsoft', domain: 'login.microsoftonline.com' },
  facebook: { name: 'Facebook', domain: 'www.facebook.com' },
};

export interface SsoRedirectViewProps {
  provider: SsoRedirectProvider;
  /** Cancelar la salida y volver al login. */
  onCancel: () => void;
}

export function SsoRedirectView({ provider, onCancel }: SsoRedirectViewProps) {
  const { name, domain } = PROVIDER_META[provider];
  const t = useDict(SSO_DICTIONARIES).redirect;

  return (
    <div
      data-page-id="PAGE-R002.C010-sso-redirect"
      className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--color-surface)] lg:grid lg:h-screen lg:grid-cols-2 lg:bg-transparent"
    >
      <AuthIconHero
        headlineA={t.hero_headline_a}
        headlineB={t.hero_headline_b.replace('{provider}', name)}
      />

      {/* CONTENIDO — redirección en curso (centrado, fiel al frame) */}
      <section
        className="relative z-10 flex flex-1 items-center justify-center bg-transparent px-[var(--space-mobile-x)] py-[var(--space-hero-stack)] lg:bg-[var(--color-surface)] lg:h-screen lg:overflow-y-auto lg:px-[var(--space-hero-right)] lg:py-[var(--space-hero-y)]"
        data-component-id="CMP-R002.C010-AUTH-SsoRedirectCard"
      >
        <div
          className="flex w-full flex-col items-center gap-[var(--space-form-stack)] text-center lg:max-w-[var(--space-form-column-width)]"
          role="status"
          aria-live="polite"
        >
          {/* Logo del proveedor en círculo, monocromo (como Figma) */}
          <span
            className="flex h-16 w-16 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)] [&_svg]:h-7 [&_svg]:w-7 [&_svg]:brightness-0"
            aria-hidden="true"
          >
            <ProviderGlyph provider={provider} />
          </span>

          <div className="flex flex-col gap-[var(--space-title-gap)]">
            <h1 className="font-[family-name:var(--font-display)] text-[length:var(--text-title-h1-size)] font-[number:var(--text-title-h1-weight)] leading-[var(--text-title-h1-line-height)] text-[var(--color-text-strong)]">
              {t.title.replace('{provider}', name)}
            </h1>
            <p className="font-[family-name:var(--font-body)] text-[length:var(--text-body-size)] leading-[var(--text-body-line-height)] text-[var(--color-text-muted)]">
              {t.subtitle.replace('{provider}', name)}
            </p>
          </div>

          <div className="flex items-center gap-[var(--space-checkbox-row)]">
            <RefreshCw
              className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)] animate-spin text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <Text
              as="span"
              className="font-[family-name:var(--font-body)] text-[length:var(--text-body-hint-size)] text-[var(--color-text-muted)]"
            >
              {t.redirecting.replace('{domain}', domain)}
            </Text>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className={cn('w-full', buttonSecondaryClassName)}
            data-component-id="CMP-R002.C010-AUTH-SsoRedirectCancel"
          >
            {t.cancel}
          </button>
        </div>
      </section>
    </div>
  );
}
