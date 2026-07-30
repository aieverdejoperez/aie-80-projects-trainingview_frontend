// CMP-SPORT-ICON — pictograma de un deporte del catálogo, resuelto por su `code`.
//
// Una sola regla, y es la razón de que este componente exista: el pictograma sale del
// `code` vía `sportGlyphForCode()` y, si el frontend no reconoce ese código, se pinta el
// GENÉRICO. Nunca el pictograma de otro deporte. Antes esto buscaba el slug en la lista
// cableada del onboarding (`lib/onboarding/sports-catalog.ts`) para sacar de ahí un icono
// de lucide; contra el catálogo real esa búsqueda fallaba en siete de los ocho deportes de
// beta, porque sus `code` se derivan del nombre en español.
//
// El COLOR no lo decide este componente: los glyphs son monocromos de línea sobre
// `currentColor`, así que lo pone el contenedor con el `colorHex` del catálogo (o con
// `NEUTRAL_SPORT_COLOR`). Ver `shared/sports-catalog/sport-presentation.ts`.

import { CUSTOM_ICONS } from '@/lib/sport-icons/custom-icon-assets';
import { cn } from '@/lib/utils/cn';
import { sportGlyphForCode } from '@/shared/sports-catalog';
import { SportGlyph } from '@/shared/ui/primitives/sport-glyph';
import { Activity, type LucideIcon } from 'lucide-react';
import Image from 'next/image';

interface SportIconProps {
  /** `code` del deporte en el catálogo (`GET /sports-catalog/sports`). */
  sport: string;
  size?: number;
  className?: string;
  /** Estilos inline; el sitio natural para `color: <colorHex del catálogo>`. */
  style?: React.CSSProperties;
  /** Si false, expone aria-label; si true (default) marca el icono decorativo. */
  decorative?: boolean;
  ariaLabel?: string;
}

export function SportIcon({
  sport,
  size = 24,
  className,
  style,
  decorative = true,
  ariaLabel,
}: SportIconProps) {
  const glyph = sportGlyphForCode(sport);

  // Deporte que el set de Figma no cubre → pictograma genérico de actividad. Es la
  // opción fea a propósito: un deporte sin identidad visual es un defecto menor; uno
  // disfrazado de otro es una mentira que el usuario no puede detectar.
  if (!glyph) {
    return (
      <Activity
        size={size}
        style={style}
        aria-hidden={decorative ? 'true' : undefined}
        aria-label={decorative ? undefined : (ariaLabel ?? sport)}
        data-component-id="CMP-SPORT-ICON"
        data-sport={sport}
        data-sport-glyph="generic"
        className={cn('shrink-0', className)}
      />
    );
  }

  return (
    <SportGlyph
      name={glyph}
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
// (cualquier icon id del registry CUSTOM_ICONS, no necesariamente un `code` de deporte),
// renderiza la ilustración multicolor; si no, fallback al lucide.
//
// Se separa de SportIcon porque ActivityIcon dibuja ACTIVIDADES, que tienen registry
// propio de ilustraciones ('mtb', 'gravel', 'nu-plan'…) y no un `code` de deporte.
interface ActivityIconProps {
  /** lucide fallback (siempre presente en ActivityMeta). */
  icon: LucideIcon;
  /** Override opcional con icon id del registry CUSTOM_ICONS ('trail', 'mtb', …). */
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
