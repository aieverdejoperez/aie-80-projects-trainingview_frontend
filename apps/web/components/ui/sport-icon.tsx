// CMP-SPORT-ICON — el icono de un deporte. UN solo lenguaje: pictograma de línea.
//
// QUÉ ESTABA ROTO Y POR QUÉ NO ERA UN DESCUIDO DE ESTILO
//
// Este componente elegía entre DOS cosas que no se parecen en nada según si existía o no
// un archivo en `SPORT_CUSTOM_ICONS`: una ilustración multicolor (`<img>`) cuando el
// asset estaba, y un icono de línea de lucide cuando faltaba. Como el set de assets tiene
// `running`, `cycling`, `triathlon` y `strength` pero NO `swimming`, la fila de chips de
// deporte salía con cuatro ilustraciones de colores y Natación en trazo gris. En la misma
// fila, a la misma altura. No era un icono mal elegido: era el componente cayéndose a otro
// sistema por un archivo que no existe.
//
// Y las ilustraciones contradicen la marca. El comentario que había aquí lo decía sin
// darse cuenta —«son ilustraciones con identidad cromática propia»—: una identidad que no
// es la nuestra. La regla de la casa es icono NEUTRO, el color sólo como señal.
//
// AHORA: `SportGlyph` (`shared/ui`), monocromo y heredando `currentColor`, que además ya
// era el sistema mayoritario del producto (27 archivos frente a 11). Cuando una disciplina
// no tiene pictograma —triatlón, escalada— se cae al icono de lucide del catálogo, y eso
// SÍ vale como respaldo porque los dos son trazo monocromo al mismo grosor: el relevo no
// se nota. El salto de antes se notaba porque iba de ilustración a trazo.
//
// El color del deporte se aplica en el CONTENEDOR (`colorHex` del catálogo), nunca al
// glifo: así el mismo icono sirve en una chapa neutra y en una pastilla teñida.

// Nota de integración (11-08-2026): beta movió el registro de assets a
// `lib/sport-icons/` y retiró `lib/onboarding/sports-catalog` —la lista de deportes
// escrita a mano que el gate `catalog:audit` persigue—. El criterio de esta pantalla no
// cambia: el pictograma sale de `sportGlyphForCode`, del catálogo REAL.
import { CUSTOM_ICONS } from '@/lib/sport-icons/custom-icon-assets';
import { cn } from '@/lib/utils/cn';
import { sportGlyphForCode } from '@/shared/sports-catalog';
import { SportGlyph } from '@/shared/ui';
import type { LucideIcon } from 'lucide-react';
import Image from 'next/image';

interface SportIconProps {
  /** Código del catálogo real ('running', 'cycling-road'…). */
  sport: string;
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
  const glyph = sportGlyphForCode(sport);

  // SIEMPRE pictograma de línea, tenga o no glifo propio: `SportGlyph` sin `name` pinta
  // el hueco a la medida en lugar de crashear, y así una disciplina sin dibujo —triatlón,
  // escalada— no rompe la fila cayéndose a otro sistema de iconos. Ése era justo el
  // problema: cuatro ilustraciones de colores y una en trazo gris, a la misma altura.
  return (
    <SportGlyph
      name={glyph}
      size={size}
      // `fill` ya no recorta un bitmap: estira el SVG al hueco que le den. Se mantiene
      // porque las tarjetas de onboarding reservan un slot fijo y esperan que el icono
      // lo llene.
      {...(fill ? { width: '100%', height: '100%' } : {})}
      style={style}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={decorative ? undefined : ariaLabel}
      role={decorative ? undefined : 'img'}
      data-component-id="CMP-SPORT-ICON"
      data-sport={sport}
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
