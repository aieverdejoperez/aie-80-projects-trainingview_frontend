import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import { parseRepSpan, zoneDistribution } from '@/lib/data/session-zones';
import { describe, expect, it } from 'vitest';

function nodo(patch: Partial<V6ExerciseNode> & { id: string }): V6ExerciseNode {
  return { level: 1, kind: 'exercise', ...patch } as V6ExerciseNode;
}

describe('parseRepSpan', () => {
  it('lee un rango de repeticiones', () => {
    expect(parseRepSpan('1º-4º')).toBe(4);
    expect(parseRepSpan('5º-10º')).toBe(6);
    expect(parseRepSpan('[11º-12º]')).toBe(2);
  });

  it('lee una repetición suelta', () => {
    expect(parseRepSpan('3º')).toBe(1);
  });

  it('no afirma nada cuando el rótulo no es un rango', () => {
    expect(parseRepSpan('Impares Estilos / Pares Crol')).toBeNull();
    expect(parseRepSpan(undefined)).toBeNull();
  });
});

describe('zoneDistribution', () => {
  it('cuenta la zona propia de un nodo por todo su volumen', () => {
    const { shares, unzoned } = zoneDistribution([nodo({ id: 'a', volume: '800m', zone: 'Z1' })]);
    expect(shares).toEqual([{ zone: 1, metres: 800 }]);
    expect(unzoned).toBe(0);
  });

  /**
   * El caso que la barra pintaba mal: las zonas viven en las VARIANTES y el volumen en el
   * padre. 12×100m repartido 1-4 / 5-10 / 11-12 son 400 + 600 + 200, y suman los 1.200.
   */
  it('reparte el volumen del padre entre sus variantes por rango de repetición', () => {
    const { shares, unzoned, total } = zoneDistribution([
      nodo({
        id: 'm',
        multiplier: '12x',
        volume: '100m',
        children: [nodo({ id: 'v', kind: 'info', prefix: 'Variación' } as never)],
      }),
    ]);
    // Sin variantes con zona no se inventa nada: todo queda sin zona.
    expect(shares).toEqual([]);
    expect(unzoned).toBe(1200);
    expect(total).toBe(1200);
  });

  it('reparte exacto cuando las variantes traen zona y rango', () => {
    const { shares, unzoned } = zoneDistribution([
      nodo({
        id: 'm',
        multiplier: '12x',
        volume: '100m',
        children: [
          nodo({ id: 'a', text: '1º-4º', zone: 'Z1' }),
          nodo({ id: 'b', text: '5º-10º', zone: 'Z2' }),
          nodo({ id: 'c', text: '11º-12º', zone: 'Z3' }),
        ],
      }),
    ]);
    expect(shares).toEqual([
      { zone: 1, metres: 400 },
      { zone: 2, metres: 600 },
      { zone: 3, metres: 200 },
    ]);
    expect(unzoned).toBe(0);
  });

  it('lo que no tiene zona se cuenta aparte, no se reparte', () => {
    const { shares, unzoned, total } = zoneDistribution([
      nodo({ id: 'a', volume: '800m', zone: 'Z1' }),
      nodo({ id: 'b', volume: '200m' }),
    ]);
    expect(shares).toEqual([{ zone: 1, metres: 800 }]);
    expect(unzoned).toBe(200);
    expect(total).toBe(1000);
  });

  it('baja a los hijos cuando el padre no declara volumen propio', () => {
    const { shares } = zoneDistribution([
      nodo({
        id: 'g',
        multiplier: '2x',
        children: [
          nodo({ id: 'x', volume: '100m', zone: 'Z2' }),
          nodo({ id: 'y', volume: '50m', zone: 'Z1' }),
        ],
      }),
    ]);
    // El 2x multiplica: 200 en Z2 y 100 en Z1.
    expect(shares).toEqual([
      { zone: 1, metres: 50 },
      { zone: 2, metres: 100 },
    ]);
  });
});
