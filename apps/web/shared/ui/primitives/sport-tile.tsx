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
//  · Si el frontend no reconoce el deporte, `SportGlyph` pinta el genérico: nunca se
//    sustituye por el pictograma de otro deporte.

import { cn } from '@/lib/utils/cn';
import {
  sportColorFromHex,
  sportGlyphForCode,
  useSportColorResolver,
} from '@/shared/sports-catalog';
import { SportGlyph } from './sport-glyph';

export type SportTileSize = 'sm' | 'md' | 'lg';

const SIZE: Record<SportTileSize, number> = { sm: 24, md: 30, lg: 40 };

export interface SportTileProps {
  /** `code` del catálogo deportivo. */
  sport: string;
  /** Color servido por el catálogo. Sin él se consulta dinámicamente al catálogo del backend. */
  colorHex?: string | null;
  size?: SportTileSize | number;
  /** Nombre accesible. Sin él la baldosa es decorativa y se oculta a lectores. */
  label?: string;
  className?: string;
}

export function SportTile({ sport, colorHex, size = 'md', label, className }: SportTileProps) {
  const px = typeof size === 'number' ? size : SIZE[size];
  const glyph = sportGlyphForCode(sport);
  const resolveColor = useSportColorResolver();
  // `colorHex` explícito del llamante manda; si no llega, se resuelve dinámicamente desde la BD del catálogo.
  const background = colorHex ? sportColorFromHex(colorHex) : resolveColor(sport);

  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      title={label}
      style={{
        width: px,
        height: px,
        borderRadius: Math.round(px * 0.3),
        backgroundColor: background,
      }}
      className={cn('flex shrink-0 items-center justify-center text-white', className)}
    >
      <SportGlyph name={glyph} size={Math.round(px * 0.58)} className="text-white" />
    </span>
  );
}
