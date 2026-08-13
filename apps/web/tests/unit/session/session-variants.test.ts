// La relación VARIACIÓN ↔ SERIE, fijada por escrito.
//
// Se perdía en el camino: la tarjeta del bloque bajaba al cuerpo los hijos del nodo raíz
// como nodos de primer nivel, así que las cuatro variaciones de un `12×100m` llegaban
// sueltas y el árbol —que sólo puede agrupar lo que le llega agrupado— pintaba cuatro
// tarjetas hermanas, cada una con su marco y su carril vacío. Estas pruebas cubren las dos
// mitades de la regla, que es lo que hacía falta para no volver a partir el bloque.

import { splitVariantChildren } from '@/components/sesiones/session-structure-summary';
import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import { describe, expect, it } from 'vitest';

function nodo(patch: Partial<V6ExerciseNode> & { id: string }): V6ExerciseNode {
  return { level: 1, kind: 'exercise', ...patch } as V6ExerciseNode;
}

/** `12×100m` con sus cuatro variaciones dentro del envoltorio `info Variación`. */
const serieConVariaciones = nodo({
  id: 'm1-1',
  multiplier: '12x',
  volume: '100m',
  children: [
    nodo({
      id: 'm1-1-var',
      kind: 'info',
      prefix: 'Variación',
      children: [
        nodo({ id: 'estilo', text: 'Impares Estilos / Pares Crol' }),
        nodo({
          id: 'a',
          text: '1º-4º',
          zone: 'Z1',
          rest: { mode: 'd', value: "10''" },
        }),
        nodo({
          id: 'b',
          text: '5º-10º',
          zone: 'Z2',
          rest: { mode: 'd', value: "20''" },
        }),
        nodo({
          id: 'c',
          text: '11º-12º',
          zone: 'Z3',
          rest: { mode: 'd', value: "30''" },
        }),
      ],
    }),
  ],
});

describe('splitVariantChildren', () => {
  it('atraviesa el envoltorio `info Variación` y devuelve las cuatro variaciones', () => {
    const { variants, blocks } = splitVariantChildren(serieConVariaciones);

    // El envoltorio no dice nada por sí mismo, así que no cuenta como variación: si se
    // quedara, la caja hundida abriría con una línea en blanco.
    expect(variants.map((v) => v.node.id)).toEqual(['estilo', 'a', 'b', 'c']);
    expect(blocks).toEqual([]);
  });

  it('da a cada variación una clave estable con su ruta en el árbol', () => {
    const { variants } = splitVariantChildren(serieConVariaciones, 'm1-1-');

    expect(variants.map((v) => v.key)).toEqual([
      'm1-1-m1-1-var-estilo',
      'm1-1-m1-1-var-a',
      'm1-1-m1-1-var-b',
      'm1-1-m1-1-var-c',
    ]);
  });

  it('un nodo que SÓLO repite no tiene variaciones: cuelga rondas', () => {
    // El `3×` de un bloque de tres rondas envuelve cada ronda en el mismo `info Variación`
    // (lo necesita `computeTotalMeters` para sumarlas en vez de multiplicarlas). Sin la
    // condición de línea propia, esas tres rondas se aplanarían a texto dentro de la caja
    // de variaciones y el bloque perdería sus tres series con su `4x` y su descanso.
    const bloque = nodo({
      id: 'm2-root',
      multiplier: '3x',
      rest: { mode: 'd', value: "1'" },
      children: [
        nodo({
          id: 'ronda-1',
          kind: 'info',
          prefix: 'Variación',
          children: [nodo({ id: 'r1-serie', multiplier: '4x', volume: '100m' })],
        }),
        nodo({
          id: 'ronda-2',
          kind: 'info',
          prefix: 'Variación',
          children: [nodo({ id: 'r2-serie', multiplier: '4x', volume: '100m' })],
        }),
      ],
    });

    const { variants, blocks } = splitVariantChildren(bloque);

    expect(variants).toEqual([]);
    expect(blocks.map((b) => b.id)).toEqual(['ronda-1', 'ronda-2']);
  });

  it('separa las variaciones de la estructura cuando la serie tiene las dos cosas', () => {
    const serie = nodo({
      id: 'raiz',
      volume: '800m',
      children: [
        nodo({ id: 'var', kind: 'info', text: '[1º-2º]', zone: 'Z2' }),
        nodo({ id: 'sub', volume: '200m' }),
      ],
    });

    const { variants, blocks } = splitVariantChildren(serie);

    expect(variants.map((v) => v.node.id)).toEqual(['var']);
    expect(blocks.map((b) => b.id)).toEqual(['sub']);
  });
});
