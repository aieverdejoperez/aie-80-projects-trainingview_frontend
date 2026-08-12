import { railOf, resolveBlockRail } from '@/lib/data/session-block-rail';
import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import { describe, expect, it } from 'vitest';

function nodo(patch: Partial<V6ExerciseNode> & { id: string }): V6ExerciseNode {
  return { level: 1, kind: 'exercise', ...patch } as V6ExerciseNode;
}

describe('railOf', () => {
  it('devuelve la repetición en minúscula y el descanso rotulado', () => {
    expect(railOf(nodo({ id: 'a', multiplier: '12X', rest: { mode: 'd', value: "1'" } }))).toEqual({
      repeatLabel: '12x',
      restLabel: "d./1'",
    });
  });

  it('no devuelve carril cuando el nodo no repite ni descansa', () => {
    expect(railOf(nodo({ id: 'a', volume: '200m' }))).toBeNull();
    expect(railOf(null)).toBeNull();
  });
});

describe('resolveBlockRail', () => {
  /** Caso (a): el raíz repite — `12×100m`. */
  it('usa la repetición del nodo raíz cuando la tiene', () => {
    const cuerpo = [nodo({ id: 'v1' }), nodo({ id: 'v2' })];
    const { rail, nodes, hoisted } = resolveBlockRail(
      nodo({ id: 'raiz', multiplier: '12x', volume: '100m' }),
      cuerpo,
    );
    expect(rail).toEqual({ repeatLabel: '12x', restLabel: undefined });
    expect(nodes).toBe(cuerpo);
    expect(hoisted).toBe(false);
  });

  /**
   * Caso (b): el raíz sólo declara el total y quien repite es el grupo que cuelga. Es el
   * calentamiento —`800m` con `2x (200 Crol / 100 Pies / 100 Pull)`— y el que se pintaba
   * distinto que los demás, con una caja de más.
   */
  it('sube la repetición del hijo único y lo sustituye por sus hijos', () => {
    const hijos = [nodo({ id: 'a', volume: '200m' }), nodo({ id: 'b', volume: '100m' })];
    const { rail, nodes, hoisted } = resolveBlockRail(nodo({ id: 'raiz', volume: '800m' }), [
      nodo({ id: 'g', multiplier: '2x', children: hijos }),
    ]);
    expect(rail).toEqual({ repeatLabel: '2x', restLabel: undefined });
    expect(nodes).toEqual(hijos);
    expect(hoisted).toBe(true);
  });

  /**
   * Con hermanos NO se sube: el carril del bloque abrazaría también a los que no repiten y
   * estaría afirmando que se repiten todos.
   */
  it('no sube nada cuando el cuerpo tiene más de un nodo', () => {
    const cuerpo = [
      nodo({
        id: 'g',
        multiplier: '2x',
        children: [nodo({ id: 'a', volume: '200m' })],
      }),
      nodo({ id: 'suelto', volume: '50m' }),
    ];
    const { rail, nodes, hoisted } = resolveBlockRail(nodo({ id: 'raiz', volume: '450m' }), cuerpo);
    expect(rail).toBeNull();
    expect(nodes).toBe(cuerpo);
    expect(hoisted).toBe(false);
  });

  it('no sube un hijo único que no repite', () => {
    const cuerpo = [nodo({ id: 'g', children: [nodo({ id: 'a', volume: '200m' })] })];
    expect(resolveBlockRail(nodo({ id: 'raiz' }), cuerpo)).toEqual({
      rail: null,
      nodes: cuerpo,
      hoisted: false,
    });
  });

  it('el nodo raíz manda sobre el hijo: no se suben dos repeticiones a la vez', () => {
    const { rail, hoisted } = resolveBlockRail(nodo({ id: 'raiz', multiplier: '3x' }), [
      nodo({
        id: 'g',
        multiplier: '4x',
        children: [nodo({ id: 'a', volume: '100m' })],
      }),
    ]);
    expect(rail).toEqual({ repeatLabel: '3x', restLabel: undefined });
    expect(hoisted).toBe(false);
  });
});
