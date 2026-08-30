// SportTile — la marca de un deporte. Cuadrado redondeado, FONDO del color del deporte
// y glifo BLANCO.
//
// Es la única forma correcta de enseñar un deporte en TrainingView, y estaba escrita a
// mano en cuatro sitios (`session-editor-header`, `calendar-view`, `weekly-planner-view`
// y la feature de atletas) con medidas distintas. En Atletas además había una segunda
// forma —píldora con borde y el glifo teñido del color del deporte— que ni se parece a
// la del calendario y que encima repite el nombre del deporte al lado del icono.
//
// Reglas que encapsula (ver `shared/design/tokens/sports.ts` y el manual de marca):
//  · El color lo pone el CATÁLOGO (`colorHex`); si no hay, se pinta neutro.
//  · El glifo va SIEMPRE blanco: es la única excepción viva a "icono negro sobre gris".
//  · Radio ≈ 0,30 · lado y glifo ≈ 0,58 · lado, que es la proporción del Figma.
//  · Si el frontend no reconoce el deporte se pinta su INICIAL sobre el color, nunca el
//    pictograma de otro deporte — disfrazar un deporte de otro es peor que no dibujarlo.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUE LA INICIAL, Y NO NADA (27-08-2026)
//
// Esta misma nota decia antes que «SportGlyph pinta el genérico». Era FALSO: `SportGlyph`
// se defiende de un nombre desconocido devolviendo un `<svg>` SIN NINGUN TRAZO
// (sport-glyph.tsx:299, «Sin glyph → no se pinta ningún trazo»), y como esta baldosa lo
// mete dentro de un cuadrado de color, el resultado en pantalla es una CAJITA DE COLOR
// VACIA. El comentario describia una intencion, no el comportamiento, y por eso nadie lo
// vio en ocho sitios distintos.
//
// Donde se ve: el catalogo real de beta trae ~19 entradas —deportes Y especialidades
// (Alimentacion, Fisioterapia, Psicologia del deporte, Remo…)— y el mapa de pictogramas
// del frontend cubre 8. Todo lo demas salia como un cuadradito de color mudo, tambien en
// los modales de invitar. El fixture local solo tiene esos 8, asi que en desarrollo no se
// reproducia: el agujero solo mordia en beta.
//
// El backend NO sirve iconos —`AppSportDto` es `id, code, name, isActive, colorHex,
// type`— asi que el pictograma es y seguira siendo cosa del frontend hasta que se le
// anada un campo. Mientras tanto, la inicial usa SOLO dato real (el nombre y el color del
// catalogo) y no inventa ningun dibujo.

import { cn } from '@/lib/utils/cn';
import { defaultSportColor, sportColorFromHex, sportGlyphForCode } from '@/shared/sports-catalog';
import { SportGlyph } from './sport-glyph';

export type SportTileSize = 'sm' | 'md' | 'lg';

const SIZE: Record<SportTileSize, number> = { sm: 24, md: 30, lg: 40 };

export interface SportTileProps {
  /** `code` del catálogo deportivo. */
  sport: string;
  /** Color servido por el catálogo. Sin él se cae al color por defecto del deporte. */
  colorHex?: string | null;
  /**
   * Tamaño del lado: una de las tres medidas del sistema, o un número de píxeles cuando
   * la baldosa hace de distintivo sobre otra cosa (un avatar, una píldora) y tiene que
   * casar con ella.
   *
   * Acepta número a propósito: el lado se aplica por `style` inline —lo exige el glifo,
   * que necesita el número para calcular su proporción— y por tanto GANA a cualquier
   * clase de tamaño. Quien escribía `size="lg" className="size-14"` creía estar pintando
   * 56 px y pintaba 40.
   */
  size?: SportTileSize | number;
  /**
   * Forma de la baldosa. Por defecto CUADRADA con esquinas redondeadas, que es como sale en
   * las quince pantallas que ya la usan.
   *
   * `"circulo"` existe porque el muro social la dibuja redonda: en el nodo `19136:7426` es un
   * circulo de 30 px junto al nombre de quien publica, no una baldosa. Se anade como opcion
   * en vez de cambiar el radio global para no tocar esas quince pantallas de paso.
   */
  forma?: 'cuadrado' | 'circulo';
  /** Nombre accesible. Sin él la baldosa es decorativa y se oculta a lectores. */
  label?: string;
  /**
   * Nombre visible del catálogo. Se usa para la INICIAL cuando el frontend no tiene
   * pictograma de este deporte. Sin él se cae a la inicial del `code`, que siempre existe.
   */
  nombre?: string;
  className?: string;
}

export function SportTile({
  sport,
  colorHex,
  size = 'md',
  forma = 'cuadrado',
  label,
  nombre,
  className,
}: SportTileProps) {
  const px = typeof size === 'number' ? size : SIZE[size];
  const glyph = sportGlyphForCode(sport);
  // `colorHex` del catálogo manda; si no llega, el color por defecto del deporte.
  const background = colorHex ? sportColorFromHex(colorHex) : defaultSportColor(glyph ?? sport);

  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      title={label}
      style={{
        width: px,
        height: px,
        borderRadius: forma === 'circulo' ? px : Math.round(px * 0.3),
        backgroundColor: background,
      }}
      className={cn('flex shrink-0 items-center justify-center text-white', className)}
    >
      {glyph ? (
        <SportGlyph name={glyph} size={Math.round(px * 0.58)} className="text-white" />
      ) : (
        // Sin pictograma: la inicial del nombre sobre el color del catálogo. Es dato real
        // y se lee; la caja vacía no era ninguna de las dos cosas.
        <span
          className="font-display font-bold leading-none text-white"
          style={{ fontSize: Math.round(px * 0.5) }}
        >
          {(nombre || sport).trim().charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}
