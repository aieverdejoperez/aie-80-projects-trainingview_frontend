// BrandLogo — isotipo oficial de TrainingView (icono cuadrado onyx + lima).
//
// Logo reutilizable en cabeceras, hero sections y cualquier brand moment.
// El SVG vive en `/public/trainingview-logo.svg` para preservar sus colores de
// marca exactos (multicolor, no recoloreable) y evitar inline hex en
// componentes (regla B7 de boundaries:audit).
//
// Para una lockup logo + wordmark, pasa `aria-label=""` (decorativo) porque el
// wordmark de texto adyacente ya aporta el nombre accesible.

import { ASSETS } from '@/shared/assets';
import { cn } from '@/shared/utils/cn';

export interface BrandLogoProps {
  /** Etiqueta accesible. Pasar "" cuando sea decorativo junto a un wordmark. */
  'aria-label'?: string;
  className?: string;
}

export function BrandLogo({ 'aria-label': ariaLabel = 'TrainingView', className }: BrandLogoProps) {
  return (
    <img
      src={ASSETS.logo}
      alt={ariaLabel}
      className={cn('inline-block h-7 w-auto shrink-0 select-none', className)}
    />
  );
}
