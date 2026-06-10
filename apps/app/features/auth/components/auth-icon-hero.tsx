'use client';

// AuthIconHero — hero canónico "icon" del manual de marca (frames Figma 9690:678
// magic-link, 9665:541 google, 9681:588 apple, 14237:7696 recovery, 14239:7820
// 2FA, 14239:8160 códigos…). Estructura: logo arriba · badge con icono +
// titular en 2 líneas (1ª lima, 2ª onyx) · caption con rayo abajo.
//
// Componente canónico ÚNICO para este arquetipo: las pantallas de auth que lo
// usan NO replican el panel, lo consumen. View puro (regla B8).

import { Link } from '@/lib/i18n/link';
import { type LucideIcon, ShieldCheck, Zap } from 'lucide-react';
import type { ReactNode } from 'react';

import { BrandLockup, Text } from '@/shared/ui';

export interface AuthIconHeroProps {
  /** 1ª línea del titular (se pinta en lima). */
  headlineA: string;
  /** 2ª línea del titular (onyx, normalmente acaba en "."). */
  headlineB: string;
  /** Icono del badge (default escudo-check, como el manual de marca). */
  icon?: LucideIcon;
  /** Caption inferior (default brand). */
  caption?: string;
  /** Slot opcional para un icono custom (p.ej. logo de proveedor) en el badge. */
  badge?: ReactNode;
}

export function AuthIconHero({
  headlineA,
  headlineB,
  icon: BadgeIcon = ShieldCheck,
  caption = 'Optimización de alto rendimiento',
  badge,
}: AuthIconHeroProps) {
  return (
    <aside
      className="relative z-10 flex flex-col gap-[var(--space-hero-stack)] overflow-hidden bg-transparent px-[var(--space-mobile-x)] pt-[var(--space-hero-stack)] pb-[var(--space-hero-stack)] lg:justify-between lg:gap-0 lg:bg-[var(--color-surface-inset)] lg:px-[var(--space-hero-x)] lg:py-[var(--space-hero-y)]"
      data-component-id="CMP-AUTH-v2-IconHero"
    >
      <Link
        href="/"
        aria-label="TrainingView, ir a inicio"
        className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
      >
        <BrandLockup />
      </Link>

      {/* Badge icono + titular — solo desktop (móvil queda limpio con logo + form). */}
      <div className="relative z-10 hidden flex-col items-start gap-[var(--space-hero-stack)] lg:flex">
        <span
          className="flex h-16 w-16 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)]"
          aria-hidden="true"
        >
          {badge ?? (
            <BadgeIcon className="h-7 w-7 text-[var(--color-text-strong)]" strokeWidth={2} />
          )}
        </span>
        <p className="font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] uppercase italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
          <span className="block text-[color:var(--color-primary)]">{headlineA}</span>
          <span className="block">{headlineB}</span>
        </p>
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
          {caption}
        </Text>
      </div>
    </aside>
  );
}
