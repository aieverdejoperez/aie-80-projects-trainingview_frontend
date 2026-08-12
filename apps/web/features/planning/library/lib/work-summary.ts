// ESTRUCTURA del árbol de trabajo para la fila colapsada de la Biblioteca.
//
// La fila cerrada enseñaba cinco métricas rotuladas —Distancia, Duración, Volumen,
// Descanso, Ritmo objetivo— y eso NO es la sesión: es su ficha técnica. "6×800" y "2'" no
// dicen si las series suben de ritmo, si hay calentamiento ni cuántos bloques hay; una
// sesión de tres bloques distintos y otra de uno se resumían con las mismas cinco casillas.
//
// Aquí se emite el árbol REAL a una secuencia legible: `800m + 12×100m + 4×100m Crol
// d./30" + …`. Cambia la pregunta que contesta la fila: de "cuánto mide" a "qué es".
//
// POR QUÉ ESTO YA NO APLANA
// -------------------------
// La versión anterior (`flattenWork`) devolvía una LISTA PLANA: un tramo suelto
// `{kind:'repeat'}` con el `2x` y, detrás, como HERMANAS suyas, las líneas que ese `2x`
// multiplica. Al aplanar se tiraba lo único que hace falta para dibujar el bloque: la
// relación padre-hijo. La vista recibía `2x`, `2x`, línea, línea… sin ninguna marca de
// dónde empieza y acaba cada grupo, así que NO PODÍA agruparlos aunque quisiera — y por eso
// los dos `2x` salían amontonados a la izquierda, despegados de lo que multiplican. No era
// un problema de CSS: el dato ya llegaba desestructurado.
//
// Se emite un ÁRBOL y la vista pinta cada grupo como una caja que contiene a sus hijos.
// Alternativa descartada: seguir con la lista plana añadiendo marcas de apertura y cierre.
// Rinde lo mismo pero obliga a la vista a reconstruir la pila dentro de un `map()`, y una
// marca que falte (o que sobre) produce una anidación incorrecta que ningún tipo detecta.
// Con un árbol, la estructura la garantiza el compilador.
//
// Lo que NO se pierde por el camino, que era el fallo de la tira del editor:
//
//  · LA REPETICIÓN DEL BLOQUE. Un `3×` que envuelve tres rondas se emitía como tres
//    segmentos sueltos y el `3×` desaparecía, así que el resumen decía 1.350 m de trabajo
//    donde había 4.050. Ahora el bloque ABRE una caja con su `3×` y su descanso, y lo que
//    multiplica va dentro.
//  · LAS VARIANTES. Las zonas viven ahí (`1º-4º Z1`) y se quedaban fuera por no tener
//    volumen propio. Y viajan COLGADAS de su serie, no sueltas detrás: son "esta serie según
//    la repetición", no trabajo adicional.

import type {
  LibraryWorkBlockVM,
  LibraryWorkLineVM,
  LibraryWorkNodeVM,
} from '../components/library-view-props';

/**
 * Un nodo del resumen. Conserva la jerarquía del árbol de trabajo:
 *  · `group` = un bloque que REPITE (o que descansa entre vueltas). Su `2x` manda sobre
 *    todo lo que lleva en `children`, a la profundidad que sea.
 *  · `line`  = una serie, con sus variantes por repetición colgando de ella.
 */
export type WorkSummaryNode =
  | {
      kind: 'line';
      id: string;
      line: LibraryWorkLineVM;
      variants: LibraryWorkLineVM[];
    }
  | {
      kind: 'group';
      id: string;
      repeatLabel?: string;
      restLabel?: string;
      children: WorkSummaryNode[];
    };

function isBlock(node: LibraryWorkNodeVM): node is LibraryWorkBlockVM {
  return node.type === 'block';
}

/**
 * Traduce el árbol de trabajo al árbol del resumen, en orden de lectura.
 *
 * Un bloque que repite abre su propio grupo y se lleva dentro a sus hijos. Uno que SÓLO
 * agrupa no tiene nada propio que decir —no repite, no descansa— y sus hijos SUBEN al nivel
 * del padre: pintarlo como grupo abriría una caja vacía delante de sus hijos. Es lo mismo
 * que hace el árbol desplegado, así que las dos vistas anidan igual.
 */
export function groupWork(nodes: ReadonlyArray<LibraryWorkNodeVM>, prefix = ''): WorkSummaryNode[] {
  const out: WorkSummaryNode[] = [];

  for (const node of nodes) {
    if (isBlock(node)) {
      const children = groupWork(node.children, `${prefix}${node.id}-`);
      if (node.repeatLabel || node.restLabel) {
        out.push({
          kind: 'group',
          id: `${prefix}${node.id}`,
          repeatLabel: node.repeatLabel,
          restLabel: node.restLabel,
          children,
        });
      } else {
        out.push(...children);
      }
      continue;
    }

    out.push({
      kind: 'line',
      id: `${prefix}${node.id}`,
      line: node,
      variants: node.variants,
    });
  }

  return out;
}

/** Los datos de una línea, en el mismo orden en que se pintan. */
function lineText(line: LibraryWorkLineVM): string {
  return [line.amount, line.note, line.zone, line.rest].filter(Boolean).join(' ');
}

/**
 * Texto plano del resumen, para `aria-label`.
 *
 * Los paréntesis no son adorno: son la única forma de que un lector de pantalla oiga la
 * misma agrupación que se ve. "2x d./3' (4×100m … + 100m …)" dice qué multiplica el `2x`;
 * sin ellos se leía una ristra donde el `2x` parecía un tramo más.
 */
export function workSummaryText(nodes: ReadonlyArray<WorkSummaryNode>): string {
  return nodes
    .map((node) => {
      if (node.kind === 'group') {
        const marca = [node.repeatLabel, node.restLabel].filter(Boolean).join(' ');
        const dentro = workSummaryText(node.children);
        return [marca, dentro && `(${dentro})`].filter(Boolean).join(' ');
      }
      return [lineText(node.line), ...node.variants.map(lineText)].filter(Boolean).join(' + ');
    })
    .filter(Boolean)
    .join(' + ');
}
