'use client';

// AuthIconHero — hero canónico ÚNICO, fiel al componente de Figma
// `Component/Auth/HeroVisual` (14757:8814), usado por magic-link (9690:678),
// google (9665:541), apple (9681:588), recovery (14237:7696), 2FA (14239:7820)
// y códigos (14239:8160).
//
// Spec exacto del componente:
//   - Panel 640px (50%), fondo claro, padding 48px, columna justify-between:
//     [logo arriba] · [contenido central] · [caption rayo abajo].
//   - Logo TrainingView arriba-izquierda: requisito de marca del producto
//     (presente SIEMPRE en auth), aunque el componente Figma lo omita.
//   - Contenido central CENTRADO: badge 128×128 rounded-24 (surface-muted) con
//     icono 48px + titular 56px CENTRADO en 2 líneas (1ª lima, 2ª onyx).
//   - Caption inferior: icono rayo 16px + texto 10px uppercase (faint).
//
// View puro (regla B8). Solo desktop (lg+): en móvil el panel del formulario
// muestra su propio logo y el hero se oculta.

import { Link } from '@/lib/i18n/link';
import { type LucideIcon, ShieldCheck, Zap } from 'lucide-react';
import type { ReactNode } from 'react';

import { BrandLockup, Text } from '@/shared/ui';

export interface AuthIconHeroProps {
  /** 1ª línea del titular (lima). */
  headlineA: string;
  /** 2ª línea del titular (onyx, normalmente acaba en "."). */
  headlineB: string;
  /** Icono del badge (default escudo-check, como el manual de marca). */
  icon?: LucideIcon;
  /** Caption inferior (default brand). */
  caption?: string;
  /** Slot opcional para un glyph custom en el badge (p.ej. logo de proveedor). */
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
      className="relative hidden flex-col justify-between overflow-hidden bg-[var(--color-surface-inset)] p-12 lg:m-6 lg:flex lg:rounded-3xl"
      data-component-id="CMP-AUTH-v2-IconHero"
    >
      {/* Logo TrainingView arriba-izquierda (presente SIEMPRE en auth). */}
      <Link
        href="/"
        aria-label="TrainingView, ir a inicio"
        className="relative z-10 inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
      >
        <BrandLockup />
      </Link>

      {/* Contenido central — el TITULAR se centra en el panel completo (a la misma
          altura que la pill-family: login/sign-up/register-sso). El badge se posiciona
          ABSOLUTO encima del titular, fuera del flujo, para no empujarlo hacia abajo. */}
      <div className="flex flex-1 items-center justify-center">
        <div className="relative flex flex-col items-center">
          <span
            className="absolute bottom-full left-1/2 mb-10 flex size-32 -translate-x-1/2 items-center justify-center rounded-xl bg-[var(--color-surface-muted)]"
            aria-hidden="true"
          >
            {badge ?? (
              <BadgeIcon className="size-12 text-[var(--color-text-strong)]" strokeWidth={2} />
            )}
          </span>
          <p className="max-w-[448px] text-center font-[family-name:var(--font-display)] text-[length:var(--text-display-hero-size-mobile)] font-[number:var(--text-display-hero-weight)] uppercase italic leading-[var(--text-display-hero-line-height-mobile)] tracking-[var(--text-display-hero-letter-spacing-mobile)] text-[var(--color-text-strong)] lg:text-[length:var(--text-display-hero-size)] lg:leading-[var(--text-display-hero-line-height)] lg:tracking-[var(--text-display-hero-letter-spacing)]">
            <span className="block text-[color:var(--color-primary)]">{headlineA}</span>
            <span className="block">{headlineB}</span>
          </p>
        </div>
      </div>

      {/* Caption inferior con rayo. */}
      <div className="flex items-center gap-[var(--space-checkbox-row)]">
        <Zap
          aria-hidden="true"
          className="h-[var(--size-icon-sm)] w-[var(--size-icon-sm)] text-[var(--color-text-faint)]"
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
