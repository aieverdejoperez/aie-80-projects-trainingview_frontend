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
  /** Ritmo objetivo, cuando está declarado: `1'40/100`. */
  pace?: string;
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
 *
 * La caída sale del Figma 19520-16 medida a pixel: el carril exterior es (254,242,224)
 * sobre blanco y el anidado (255,250,242), o sea que el segundo nivel vale ~40 % del
 * primero. Antes iba al 75 % y los dos niveles se confundían.
 */
const RAIL_TINT_BY_DEPTH = [20, 9, 5, 3];

export function railTint(sportColor: string, depth: number): string {
  const pct = RAIL_TINT_BY_DEPTH[Math.min(depth, RAIL_TINT_BY_DEPTH.length - 1)];
  return `color-mix(in oklch, ${sportColor} ${pct}%, transparent)`;
}

/** La chapa de una zona. Aquí y no suelta por ahí: la pintan la línea y el resumen. */
function ZoneChip({ zone, color }: { zone: string; color?: string }) {
  return (
    <span
      className="flex h-4 shrink-0 items-center rounded-[5px] px-2 text-[11px] font-black leading-none text-[color:var(--color-text-strong)]"
      style={{ backgroundColor: color }}
    >
      {zone}
    </span>
  );
}

/** Los datos de una línea en el orden en que se pintan. Para `title` y lectores de pantalla. */
function textoDe(line: WorkLineVM): string {
  return [line.amount, line.note, line.zone, line.rest, line.pace].filter(Boolean).join(' ');
}

/**
 * Las zonas que tocan unas variaciones, sin repetir y en orden de aparición.
 *
 * Es lo que queda de una variación cuando se minimiza: `1º-4º Z1 d./10"` en una tira no es
 * un dato, es una fila de tabla metida donde no cabe. La zona sí: dice lo duro que es el
 * bloque, que es lo único que se le pide a un resumen.
 */
function zonasDistintas(variants: ReadonlyArray<WorkLineVM>): (WorkLineVM & { zone: string })[] {
  const vistas = new Set<string>();
  const out: (WorkLineVM & { zone: string })[] = [];
  for (const variant of variants) {
    const { zone } = variant;
    if (!zone || vistas.has(zone)) continue;
    vistas.add(zone);
    out.push({ ...variant, zone });
  }
  return out;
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
  renderChip?: (field: 'amount' | 'note' | 'zone' | 'rest' | 'pace', node: ReactNode) => ReactNode;
}) {
  const wrap = (field: 'amount' | 'note' | 'zone' | 'rest' | 'pace', node: ReactNode) =>
    renderChip ? renderChip(field, node) : node;

  const zoneChip = line.zone ? <ZoneChip zone={line.zone} color={line.zoneColor} /> : null;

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

  // El ritmo objetivo NO va en el minimizado. Es el dato más fino de la línea y en una tira
  // de tres series seguidas son tres cifras casi idénticas (1'40/100, 1'35/100, 1'30/100)
  // que se leen como ruido: ocupan el ancho que necesita la estructura y no dicen nada que
  // no diga ya la zona. Se ve al desplegar, que es donde se ajusta.
  if (line.pace && !dense) {
    tail.push({
      key: 'pace',
      node: wrap(
        'pace',
        <span className="shrink-0 text-xs font-medium tabular-nums text-[color:var(--color-text-muted)]">
          {line.pace}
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
 * El carril SIEMPRE se pinta, repita el nodo o no. Medido a pixel sobre el Figma
 * 19520-16: la banda del nivel 0 vale (254,242,224) de arriba abajo —también en la fila
 * que no repite— y la del nivel 1, (255,250,242). Nunca blanco.
 *
 * Es lo que le da CUERPO a la columna: la banda continua es la que dice "todo esto cuelga
 * del mismo bloque". Cortarla en las filas sin repetición troceaba el bloque en pedazos
 * sueltos y encima dejaba huecos blancos con forma de error.
 *
 * Los datos, en cambio, van ARRIBA y no centrados: el `2x` de una serie de cuatro filas
 * tiene que leerse a la altura de la primera, que es donde empieza lo que multiplica.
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
      style={{ backgroundColor: railTint(sportColor, depth) }}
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

/**
 * Serie: su línea y, si las tiene, las variantes por repetición en su caja hundida.
 *
 * `dense` es la MISMA serie encogida para un resumen de una línea (el bloque minimizado del
 * editor): mismas piezas, mismo orden y la misma caja hundida para las variantes; sólo se
 * van los 16 px de sangría y el centrado vertical, que existen para llenar el alto de una
 * fila del árbol desplegado y en una tira dejarían un hueco enorme.
 *
 * Es OPT-IN: quien no lo pasa —la Biblioteca y el árbol desplegado del editor— renderiza
 * exactamente lo de antes, byte por byte.
 */
export function WorkSet({
  set,
  variants,
  renderChip,
  renderVariantChip,
  dense = false,
}: {
  set: WorkLineVM;
  variants?: WorkLineVM[];
  renderChip?: (field: 'amount' | 'note' | 'zone' | 'rest' | 'pace', node: ReactNode) => ReactNode;
  /**
   * Lo mismo que `renderChip`, pero POR VARIANTE — la recibe como primer argumento.
   *
   * Sin él, el editor aplicaba a las cuatro variaciones el disparador de la SERIE que las
   * contiene: pulsar la zona de `1º-4º` abría (o no abría) el editor de la serie, nunca el
   * de esa variación. Es opt-in: quien no lo pasa —la Biblioteca— sigue pintando las
   * variantes como texto plano, exactamente igual que antes.
   */
  renderVariantChip?: (
    variant: WorkLineVM,
    field: 'amount' | 'note' | 'zone' | 'rest' | 'pace',
    node: ReactNode,
  ) => ReactNode;
  dense?: boolean;
}) {
  // Un nodo que solo agrupa (su volumen vive en la cabecera del bloque) no tiene nada
  // que decir en su propia línea. Pintarla igual dejaba una franja gris vacía encima
  // de las variantes, que es lo que se veía en "Bloque principal".
  const hasOwnLine = Boolean(set.amount || set.note || set.zone || set.rest);

  // MINIMIZADO: las variaciones COLAPSAN a las zonas que tocan; no se pintan como filas.
  //
  // Es lo que hacía ilegible tanto la tira de la sesión como la cabecera de un bloque
  // cerrado: una caja hundida de cuatro filas —el enunciado, y `1º-4º Z1 d./10"`,
  // `5º-10º Z2 d./20"`, `11º-12º Z3 d./30"`— incrustada en mitad de una línea. La fila
  // pasaba a medir cinco renglones, empujaba fuera todo lo que venía detrás y la cabecera
  // "de una línea" del bloque acababa siendo más alta que el bloque desplegado. Un resumen
  // que enseña lo mismo que el detalle no resume: duplica.
  //
  // `12×100m Z1 Z2 Z3` dice cuánto y cómo de duro, que es la pregunta de un minimizado. El
  // reparto exacto por repetición está a un clic —el bloque despliega— y entero en el
  // `title`, así que no se pierde nada por el camino: se aparta.
  //
  // Si NINGUNA variación trae zona no hay nada a lo que colapsar (son texto: "Impares
  // Estilos / Pares Crol"), y ahí la caja sí se gana su sitio: se cae al render de siempre.
  const zonas = dense && variants ? zonasDistintas(variants) : [];
  if (zonas.length > 0) {
    return (
      <span
        className="flex min-w-0 items-center gap-[7px]"
        title={[set, ...(variants ?? [])].map(textoDe).filter(Boolean).join(' + ')}
      >
        {hasOwnLine && <WorkLine line={set} dense renderChip={renderChip} />}
        <span className="flex shrink-0 items-center gap-[3px]">
          {zonas.map((variant) => (
            <ZoneChip key={variant.id} zone={variant.zone} color={variant.zoneColor} />
          ))}
        </span>
      </span>
    );
  }

  return (
    // 16 px de sangría, que es la del Figma: con 10 la cifra se pegaba al carril y las dos
    // cosas parecían el mismo bloque.
    //
    // Y CENTRADA en el alto de la fila (`h-full justify-center`). El carril mide 49 px
    // —chapa, hueco y descanso— y la línea 16, así que arrimada arriba dejaba 33 px de
    // vacío debajo y la fila parecía cortada por la mitad. En el Figma las filas simples
    // llevan el mismo aire arriba que abajo: 7 px y 7 px en la de 30, 15 y 15 en la de 46.
    <div
      className={cn(
        'flex min-w-0 flex-col',
        dense ? 'gap-1' : 'h-full justify-center gap-1.5 px-4 py-1',
      )}
    >
      {hasOwnLine && <WorkLine line={set} dense={dense} renderChip={renderChip} />}
      {variants && variants.length > 0 && (
        <div
          className={cn(
            'flex min-w-0 flex-col rounded-[6px] bg-[color:var(--color-surface-inset)]',
            dense ? 'gap-0.5 px-1.5 py-1' : 'gap-1 py-1.5 pl-[30px] pr-2',
          )}
        >
          {variants.map((variant) => (
            <WorkLine
              key={variant.id}
              line={variant}
              dense={dense}
              renderChip={
                renderVariantChip
                  ? (field, node) => renderVariantChip(variant, field, node)
                  : renderChip
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
