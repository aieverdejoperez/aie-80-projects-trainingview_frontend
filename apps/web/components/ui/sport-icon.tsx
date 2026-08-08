// CMP-SPORT-ICON — render del icono de un deporte.
// Decide entre asset SVG custom (ilustración multicolor con paleta fija) y fallback lucide-react.
// Los iconos NO se tiñen con el color del deporte: son ilustraciones con identidad
// cromática propia. El color del catálogo (`colorHex`) va al contenedor, no al SVG.

import type { SportSlug } from '@/features/onboarding/api/contracts';
import { CUSTOM_ICONS, SPORT_CUSTOM_ICONS } from '@/lib/onboarding/sport-icon-assets';
import { SPORTS_CATALOG } from '@/lib/onboarding/sports-catalog';
import { cn } from '@/lib/utils/cn';
import type { LucideIcon } from 'lucide-react';
import Image from 'next/image';

interface SportIconProps {
  sport: SportSlug;
  size?: number;
  /** Si true, el asset custom ocupa 100% del contenedor padre (w-full h-full object-contain).
   *  Útil en chips/cards con slot fijo (e.g. w-[36px] self-stretch). El padre debe tener dimensiones definidas. */
  fill?: boolean;
  className?: string;
  /** Estilos inline. Solo se aplican al lucide fallback (e.g. `color: sportColor` para teñirlo).
   *  Los iconos custom tienen paleta interna FIJA y NO se tiñen — el style se ignora ahí. */
  style?: React.CSSProperties;
  /** Si false, expone aria-label; si true (default) marca el icono decorativo. */
  decorative?: boolean;
  ariaLabel?: string;
}

export function SportIcon({
  sport,
  size = 24,
  fill = false,
  className,
  style,
  decorative = true,
  ariaLabel,
}: SportIconProps) {
  const customSrc = SPORT_CUSTOM_ICONS[sport];

  if (customSrc) {
    if (fill) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={customSrc}
          alt={decorative ? '' : (ariaLabel ?? sport)}
          aria-hidden={decorative ? 'true' : undefined}
          data-component-id="CMP-SPORT-ICON"
          data-sport={sport}
          className={cn('h-full w-full object-contain', className)}
        />
      );
    }
    return (
      <Image
        src={customSrc}
        alt={decorative ? '' : (ariaLabel ?? sport)}
        width={size}
        height={size}
        unoptimized
        aria-hidden={decorative ? 'true' : undefined}
        data-component-id="CMP-SPORT-ICON"
        data-sport={sport}
        className={cn('shrink-0 object-contain', className)}
      />
    );
  }

  const entry = SPORTS_CATALOG.find((s) => s.slug === sport);
  if (!entry) return null;
  const LucideCmp = entry.icon;

  return (
    <LucideCmp
      size={size}
      style={style}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={decorative ? undefined : (ariaLabel ?? sport)}
      data-component-id="CMP-SPORT-ICON"
      data-sport={sport}
      data-sport-glyph={glyph}
      className={cn('shrink-0', className)}
    />
  );
}

// CMP-ACTIVITY-ICON — wrapper para sites del calendario (session-card, modals,
// metrics-panel, views, etc.) y del catálogo de actividades. Si se pasa `customSportIcon`
// (cualquier icon id del registry CUSTOM_ICONS, no necesariamente un SportSlug),
// renderiza la ilustración multicolor; si no, fallback al lucide.
//
// Se separa de SportIcon porque ActivityIcon acepta CUALQUIER icon id (e.g., 'mtb',
// 'gravel') que NO existen como SportSlug en el contrato canónico. SportIcon sigue
// tipado a SportSlug para los chips de onboarding.
interface ActivityIconProps {
  /** lucide fallback (siempre presente en ActivityMeta). */
  icon: LucideIcon;
  /** Override opcional con icon id del registry CUSTOM_ICONS. Acepta SportSlug
   *  ('trail', 'running', 'cycling') o modalidades ('mtb', 'gravel', etc.). */
  customSportIcon?: string;
  size?: number;
  /** Si true, el asset custom ocupa 100% del contenedor padre (no aplica al lucide fallback). */
  fill?: boolean;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function ActivityIcon({
  icon: LucideCmp,
  customSportIcon,
  size = 16,
  fill = false,
  strokeWidth = 2,
  className,
  style,
}: ActivityIconProps) {
  const customSrc = customSportIcon ? CUSTOM_ICONS[customSportIcon] : undefined;

  if (customSrc) {
    if (fill) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={customSrc}
          alt=""
          aria-hidden="true"
          data-component-id="CMP-SPORT-ICON"
          data-sport={customSportIcon}
          className={cn('w-full max-h-9 object-contain', className)}
        />
      );
    }
    return (
      <Image
        src={customSrc}
        alt=""
        width={size}
        height={size}
        unoptimized
        aria-hidden="true"
        data-component-id="CMP-SPORT-ICON"
        data-sport={customSportIcon}
        className={cn('shrink-0 object-contain', className)}
      />
    );
  }

  return (
    <LucideCmp
      size={size}
      strokeWidth={strokeWidth}
      className={cn('shrink-0', className)}
      style={style}
      aria-hidden="true"
    />
  );
}
