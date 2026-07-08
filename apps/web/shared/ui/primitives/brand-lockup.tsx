import { cn } from '@/shared/utils/cn';

import { BrandLogo } from './brand-logo';

// BrandLockup — el logo OFICIAL de cabecera: isotipo real (`BrandLogo`,
// /trainingview-logo.svg) + wordmark "TRAININGVIEW" tokenizado. Tomado del diseño
// canónico de /login. ÚNICO componente de logo de la app: cámbialo aquí y cambia en
// todas las superficies. No montar lockups inline ni usar el SVG legacy.
//
// Uso en cabeceras: envolver en <Link href={ROUTES.…home()}> → clic va a inicio.
// `tone="inverse"` para fondos oscuros (el wordmark pasa a claro; el isotipo es el
// SVG de marca multicolor, visible sobre claro y oscuro).

export interface BrandLockupProps {
  /** Color del wordmark. `inverse` sobre fondos oscuros. */
  tone?: 'brand' | 'inverse';
  className?: string;
  /**
   * Clases extra SOLO para el wordmark "TRAININGVIEW". Útil para ocultarlo de forma
   * responsive dejando solo el isotipo (p.ej. `hidden sm:inline` en móvil, donde la
   * barra no tiene sitio). El isotipo aporta el nombre accesible, así que ocultar el
   * wordmark visualmente no afecta a la a11y.
   */
  wordmarkClassName?: string;
}

const WORDMARK_TONE: Record<NonNullable<BrandLockupProps['tone']>, string> = {
  brand: 'text-[var(--color-text-strong)]',
  inverse: 'text-[var(--color-surface)]',
};

export function BrandLockup({ tone = 'brand', className, wordmarkClassName }: BrandLockupProps) {
  return (
    <span className={cn('inline-flex select-none items-center gap-2', className)}>
      {/* El isotipo aporta el nombre accesible ("TrainingView"); el wordmark es
          decorativo (aria-hidden) para no leerlo dos veces. */}
      <BrandLogo className="h-7 w-auto" />
      <span
        aria-hidden="true"
        className={cn(
          'font-[family-name:var(--text-wordmark-font)] text-[length:var(--text-wordmark-size)] font-[number:var(--text-wordmark-weight)] italic leading-[var(--text-wordmark-line-height)] tracking-[var(--text-wordmark-letter-spacing)]',
          WORDMARK_TONE[tone],
          wordmarkClassName,
        )}
      >
        TRAININGVIEW
      </span>
    </span>
  );
}
