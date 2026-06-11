// Primitivas de composición de sección (marketing/landing).
// Codifican la "gramática" recurrente documentada en shared/design/DESIGN.md §13 para
// que toda sección salga casi idéntica por construcción (consistencia enforced, no copiada).
// Solo tokens — cero hex.

import { cn } from '@/shared/utils/cn';
import type { ReactNode } from 'react';

export interface SectionShellProps {
  children: ReactNode;
  /** id de ancla (#producto, #precios…) */
  id?: string;
  /** clases extra sobre el <section> (p.ej. fondo: bg-[var(--color-surface-muted)]) */
  className?: string;
  /** clases extra sobre el contenedor interno (layout del contenido: flex/grid/gap) */
  innerClassName?: string;
  'data-component-id'?: string;
  'data-figma-node'?: string;
}

/**
 * Caparazón de sección: padding responsive + ritmo vertical + contenedor centrado
 * `max-w-[1280px]`. NUNCA anchos fijos. El contenido aporta su propio flex/grid via
 * `innerClassName` (por defecto columna centrada con gap-10).
 */
export function SectionShell({
  children,
  id,
  className,
  innerClassName,
  ...rest
}: SectionShellProps) {
  return (
    <section id={id} className={cn('w-full px-6 py-20 md:px-12 lg:px-20', className)} {...rest}>
      <div
        className={cn(
          'mx-auto flex w-full max-w-[1280px] flex-col items-center gap-10',
          innerClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}

export interface EyebrowProps {
  children: ReactNode;
  className?: string;
}

/** Eyebrow = texto plano en mayúsculas (NO pastilla). DESIGN.md §13. */
export function Eyebrow({ children, className }: EyebrowProps) {
  return (
    <span
      className={cn(
        'text-sm font-semibold uppercase tracking-[2px] text-[var(--color-text-faint)]',
        className,
      )}
    >
      {children}
    </span>
  );
}

export interface SectionHeaderProps {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: 'center' | 'left';
  className?: string;
  /** Override del H2 (p.ej. la CTA final usa 44px en vez del 38px por defecto). */
  titleClassName?: string;
}

/**
 * Cabecera de sección: eyebrow + H2 display + subhead. Tamaños/tracking del design
 * system (DESIGN.md §13). Centrada por defecto.
 */
export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  className,
  titleClassName,
}: SectionHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-3',
        align === 'center' ? 'items-center text-center' : 'items-start',
        className,
      )}
    >
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <h2
        className={cn(
          'font-[family-name:var(--font-display)] text-[38px] font-extrabold leading-tight tracking-[-0.76px] text-[color:var(--color-text-strong)]',
          titleClassName,
        )}
      >
        {title}
      </h2>
      {subtitle ? (
        <p className="max-w-[680px] text-lg leading-[1.55] text-[var(--color-text-muted)]">
          {subtitle}
        </p>
      ) : null}
    </header>
  );
}
