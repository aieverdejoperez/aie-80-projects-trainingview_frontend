// El LENGUAJE VISUAL de una sesión: carril de repetición + línea de trabajo.
//
// Vivía dentro de `features/planning/library` y por tanto el editor de sesiones no podía
// usarlo (una feature no importa de otra, regla B1), así que el editor se había inventado
// otro: una rejilla de catorce columnas con conectores de árbol, tuberías y un chip por
// campo. Dos lenguajes para el mismo dato, y ninguno de los dos reconocible desde el otro.
//
// Aquí no hay diseño nuevo: es el de la biblioteca movido tal cual a `shared/` para que
// las dos pantallas rendericen con los MISMOS componentes. Idéntico de verdad, no
// parecido — que es lo único que aguanta el paso del tiempo, porque un cambio se hace
// una vez.
//
// Dos decisiones del original que conviene no perder de vista al tocarlo:
//
//  · El carril NO desaparece cuando el bloque no repite: se queda vacío. Es lo que
//    mantiene alineadas todas las filas de un mismo nivel. Quitarlo descuelga la serie
//    suelta de sus hermanas que sí repiten.
//  · Los separadores aparecen POR HUECO EXISTENTE, no por formato fijo: una línea sin
//    material no pinta el `|` de más. Es la misma regla que `orderSessionFields`.

'use client';

import { cn } from '@/lib/utils/cn';
import { Fragment, type ReactNode } from 'react';

/** Una línea de trabajo, ya rotulada por quien la sirve. */
export interface WorkLineVM {
  id: string;
  /** `4×100 m`, `300 m`, `8'` — o el rango de una variante: `1º-2º`. */
  amount: string;
  /** Técnica o matiz: `Pull - Palas`, `Suave`. */
  note?: string;
  /** Código de zona tal cual se muestra. */
  zone?: string;
  /** Color de la zona, ya resuelto (token `--color-zone-N`). */
  zoneColor?: string;
  /** Descanso ya rotulado: `d./20"`. */
  rest?: string;
  /** Lo que no cabe en la línea y viaja al `title`. */
  detail?: string;
}

export interface WorkBlockRailVM {
  /** `2×`. Sin él el carril se pinta vacío, pero se pinta. */
  repeatLabel?: string;
  /** `d./1'`. */
  restLabel?: string;
}

/**
 * Intensidad del tinte por nivel de anidamiento (% del color del deporte sobre
 * transparente). Baja al profundizar: el bloque que manda se ve, el que cuelga se
 * insinúa. Cambiar el sentido del degradado es cambiar este array — nada más depende
 * del orden.
 */
const RAIL_TINT_BY_DEPTH = [20, 15, 10, 6];

export function railTint(sportColor: string, depth: number): string {
  const pct = RAIL_TINT_BY_DEPTH[Math.min(depth, RAIL_TINT_BY_DEPTH.length - 1)];
  return `color-mix(in oklch, ${sportColor} ${pct}%, transparent)`;
}

/** Separador entre datos de una fila. Aparece por hueco existente, no por formato fijo. */
export function WorkSep() {
  return (
    <span aria-hidden className="shrink-0 text-xs text-[color:var(--color-label)]/50">
      |
    </span>
  );
}

/**
 * Una línea de trabajo. Orden: `cantidad · técnica · zona · descanso`.
 * En modo `dense` (bloque colapsado) la zona se pega a la cantidad para ganar ancho.
 *
 * `renderChip` permite al EDITOR envolver cada dato en su disparador de edición sin
 * duplicar el componente: la biblioteca no lo pasa y pinta texto plano; el editor lo
 * pasa y pinta lo mismo, pero pulsable.
 */
export function WorkLine({
  line,
  dense = false,
  renderChip,
}: {
  line: WorkLineVM;
  dense?: boolean;
  renderChip?: (field: 'amount' | 'note' | 'zone' | 'rest', node: ReactNode) => ReactNode;
}) {
  const wrap = (field: 'amount' | 'note' | 'zone' | 'rest', node: ReactNode) =>
    renderChip ? renderChip(field, node) : node;

  const zoneChip = line.zone ? (
    <span
      className="flex h-4 shrink-0 items-center rounded-[5px] px-2 text-[11px] font-black leading-none text-[color:var(--color-text-strong)]"
      style={{ backgroundColor: line.zoneColor }}
    >
      {line.zone}
    </span>
  ) : null;

  const tail: { key: string; node: ReactNode }[] = [];
  if (line.note) {
    tail.push({
      key: 'note',
      node: wrap(
        'note',
        <span className="truncate text-xs font-medium text-[color:var(--color-text-muted)]">
          {line.note}
        </span>,
      ),
    });
  }
  if (!dense && zoneChip) tail.push({ key: 'zone', node: wrap('zone', zoneChip) });
  if (line.rest) {
    tail.push({
      key: 'rest',
      node: wrap(
        'rest',
        // El descanso NO es un matiz: decide si la serie es aeróbica o de calidad, así
        // que se lee con el mismo peso que la cantidad, no en gris de segunda fila.
        <span className="shrink-0 text-xs font-bold text-[color:var(--color-text-strong)]">
          {line.rest}
        </span>,
      ),
    });
  }

  return (
    <span className="flex min-w-0 items-center gap-[7px]" title={line.detail}>
      {wrap(
        'amount',
        <span className="shrink-0 text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)]">
          {line.amount}
        </span>,
      )}
      {dense && zoneChip && wrap('zone', zoneChip)}
      {tail.map((piece) => (
        <Fragment key={piece.key}>
          <WorkSep />
          {piece.node}
        </Fragment>
      ))}
    </span>
  );
}

/**
 * Carril de repetición: el `2x` y su descanso, arriba del todo y sobre el tinte del
 * deporte.
 *
 * Dos reglas que vienen del Figma (19520-16) y que se contradicen sólo en apariencia:
 *
 *  · El carril CONSERVA SU ANCHO aunque el nodo no repita. Es lo que mantiene alineadas
 *    todas las filas del nivel: sin él, la serie suelta se descuelga de sus hermanas que
 *    sí repiten y la columna deja de leerse.
 *  · Pero NO SE PINTA cuando no tiene nada que decir. Un carril teñido vacío es una
 *    mancha de color que promete un dato que no existe; el hueco en blanco ya hace el
 *    trabajo de alinear sin afirmar nada.
 *
 * Y no lleva asa de arrastre. La tenía sólo el carril de profundidad 0, así que la misma
 * columna era unas veces un dato y otras un control, según el nivel.
 */
export function RepeatRail({
  block,
  sportColor,
  depth,
  dense = false,
}: {
  block: WorkBlockRailVM | null;
  sportColor: string;
  depth: number;
  dense?: boolean;
}) {
  const tieneDato = Boolean(block?.repeatLabel || block?.restLabel);

  return (
    <span
      aria-hidden={!tieneDato}
      className={cn(
        'flex shrink-0 items-center self-stretch',
        dense
          ? 'gap-1.5 px-2.5 py-1.5'
          : cn('flex-col gap-0.5 py-2', depth === 0 ? 'w-14' : 'w-[46px]'),
      )}
      style={tieneDato ? { backgroundColor: railTint(sportColor, depth) } : undefined}
    >
      {block?.repeatLabel && (
        <span className="flex h-[17px] shrink-0 items-center rounded-[5px] bg-[color:var(--color-text-strong)] px-2 text-[11px] font-black leading-none text-[color:var(--color-surface)]">
          {block.repeatLabel}
        </span>
      )}
      {block?.restLabel && (
        <span className="shrink-0 text-[11px] font-bold leading-[14px] text-[color:var(--color-text-strong)]">
          {block.restLabel}
        </span>
      )}
    </span>
  );
}

/** Serie: su línea y, si las tiene, las variantes por repetición en su caja hundida. */
export function WorkSet({
  set,
  variants,
  renderChip,
}: {
  set: WorkLineVM;
  variants?: WorkLineVM[];
  renderChip?: (field: 'amount' | 'note' | 'zone' | 'rest', node: ReactNode) => ReactNode;
}) {
  // Un nodo que solo agrupa (su volumen vive en la cabecera del bloque) no tiene nada
  // que decir en su propia línea. Pintarla igual dejaba una franja gris vacía encima
  // de las variantes, que es lo que se veía en "Bloque principal".
  const hasOwnLine = Boolean(set.amount || set.note || set.zone || set.rest);

  return (
    // 16 px de sangría, que es la del Figma: con 10 la cifra se pegaba al carril y las dos
    // cosas parecían el mismo bloque.
    <div className="flex min-w-0 flex-col gap-1.5 px-4 py-1">
      {hasOwnLine && <WorkLine line={set} renderChip={renderChip} />}
      {variants && variants.length > 0 && (
        <div className="flex min-w-0 flex-col gap-1 rounded-[6px] bg-[color:var(--color-surface-inset)] py-1.5 pl-[30px] pr-2">
          {variants.map((variant) => (
            <WorkLine key={variant.id} line={variant} renderChip={renderChip} />
          ))}
        </div>
      )}
    </div>
  );
}
