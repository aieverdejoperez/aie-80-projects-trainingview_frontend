// APLANADO del árbol de trabajo para la fila colapsada de la Biblioteca.
//
// La fila cerrada enseñaba cinco métricas rotuladas —Distancia, Duración, Volumen,
// Descanso, Ritmo objetivo— y eso NO es la sesión: es su ficha técnica. "6×800" y "2'" no
// dicen si las series suben de ritmo, si hay calentamiento ni cuántos bloques hay; una
// sesión de tres bloques distintos y otra de uno se resumían con las mismas cinco casillas.
//
// Aquí se aplana el árbol REAL a una secuencia legible, la misma que el editor de sesiones
// enseña en su tira: `800m + 12×100m + 4×100m Crol d./30" + …`. Cambia la pregunta que
// contesta la fila: de "cuánto mide" a "qué es".
//
// Lo que NO se pierde por el camino, que era el fallo de la tira del editor:
//
//  · LA REPETICIÓN DEL BLOQUE. Un `3×` que envuelve tres rondas se emitía como tres
//    segmentos sueltos y el `3×` desaparecía, así que el resumen decía 1.350 m de trabajo
//    donde había 4.050. Ahora el bloque abre su propio segmento con su `3×` y su descanso.
//  · LAS VARIANTES. Las zonas viven ahí (`1º-4º Z1`) y se quedaban fuera por no tener
//    volumen propio.

import type {
  LibraryWorkBlockVM,
  LibraryWorkLineVM,
  LibraryWorkNodeVM,
} from '../components/library-view-props';

/** Un tramo del resumen: o la marca de repetición de un bloque, o una línea de trabajo. */
export type WorkSummarySegment =
  | { kind: 'repeat'; id: string; repeatLabel?: string; restLabel?: string }
  | { kind: 'line'; id: string; line: LibraryWorkLineVM };

function isBlock(node: LibraryWorkNodeVM): node is LibraryWorkBlockVM {
  return node.type === 'block';
}

/**
 * Aplana el árbol en orden de lectura. Un bloque que repite emite primero su marca y
 * después su contenido; uno que sólo agrupa no emite nada propio y baja directo a sus
 * hijos, igual que hace el árbol desplegado.
 */
export function flattenWork(
  nodes: ReadonlyArray<LibraryWorkNodeVM>,
  prefix = '',
): WorkSummarySegment[] {
  const out: WorkSummarySegment[] = [];

  for (const node of nodes) {
    if (isBlock(node)) {
      if (node.repeatLabel || node.restLabel) {
        out.push({
          kind: 'repeat',
          id: `${prefix}${node.id}-rep`,
          repeatLabel: node.repeatLabel,
          restLabel: node.restLabel,
        });
      }
      out.push(...flattenWork(node.children, `${prefix}${node.id}-`));
      continue;
    }

    out.push({ kind: 'line', id: `${prefix}${node.id}`, line: node });
    // Las variantes por repetición son las que llevan la zona: sin ellas el resumen se
    // queda sin el dato que más se mira.
    for (const variant of node.variants) {
      out.push({ kind: 'line', id: `${prefix}${node.id}-${variant.id}`, line: variant });
    }
  }

  return out;
}

/** Texto plano del resumen, para `aria-label`. */
export function workSummaryText(segments: ReadonlyArray<WorkSummarySegment>): string {
  return segments
    .map((seg) =>
      seg.kind === 'repeat'
        ? [seg.repeatLabel, seg.restLabel].filter(Boolean).join(' ')
        : [seg.line.amount, seg.line.note, seg.line.zone, seg.line.rest].filter(Boolean).join(' '),
    )
    .filter(Boolean)
    .join(' + ');
}
