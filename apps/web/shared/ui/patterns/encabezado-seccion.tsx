import type { ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';
import { Text } from '../primitives/text';

// Encabezado de una sección de listado — Figma S5 «Descubrir» (19147:10106) y S1.
//
// ─────────────────────────────────────────────────────────────────────────────
// LA PIEZA, Y POR QUÉ ASÍ
//
// En el Figma cada bloque de la pantalla se abre con lo mismo: una BARRA LIMA VERTICAL,
// el antetítulo en versalitas pequeñas, y —opcionalmente— un enlace alineado a la derecha
// («Ver todas las sugerencias», «Crear un club», «Ver todos los retos»).
//
// Se escribe una vez porque en esa sola pantalla aparece TRES veces, y el hub lo repetía a
// mano con un `<Text as="h3" size="lg">` distinto en cada sección: tres tamaños, tres
// pesos y ningún antetítulo. Un encabezado copiado tres veces se separa a la primera
// corrección; la barra lima es además lo que ata visualmente las secciones entre sí.
//
// La barra es DECORATIVA: no lleva texto ni papel semántico, así que va como
// pseudo-elemento visual y el título sigue siendo un encabezado de verdad para un lector
// de pantalla.

export interface EncabezadoSeccionProps {
  /** Antetítulo en versalitas. Es el rótulo real de la sección. */
  titulo: string;
  /** Enlace o acción a la derecha. Opcional: no todas las secciones tienen. */
  accion?: ReactNode;
  /** Nivel del encabezado. Por defecto `h2`, que es lo que toca bajo el `h1` de página. */
  as?: 'h2' | 'h3';
  className?: string;
}

export function EncabezadoSeccion({
  titulo,
  accion,
  as = 'h2',
  className,
}: EncabezadoSeccionProps) {
  return (
    <div
      className={cn('flex flex-wrap items-center justify-between gap-2', className)}
      data-component-id="CMP-UI-EncabezadoSeccion"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className="h-4 w-[3px] shrink-0 rounded-full bg-[color:var(--color-primary)]"
          aria-hidden="true"
        />
        <Text
          as={as}
          size="xs"
          weight="semibold"
          className="uppercase tracking-[0.1em] text-[color:var(--color-text-strong)]"
        >
          {titulo}
        </Text>
      </div>
      {accion}
    </div>
  );
}
