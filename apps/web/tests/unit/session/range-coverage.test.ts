// "X de Y cubiertas" — nada avisaba antes de que los rangos de una serie repetida
// (1º-4º, 5º-10º…) dejaran huecos o se solaparan sobre el total del multiplicador.

import { coberturaDeRangos } from '@/components/sesiones/session-node-variant-editor';
import { describe, expect, it } from 'vitest';

describe('coberturaDeRangos', () => {
  it('suma los tramos de varios rangos contra el total del multiplicador', () => {
    expect(coberturaDeRangos('12x', ['1º-4º', '5º-10º', '11º-12º'])).toEqual({
      cubiertas: 12,
      total: 12,
    });
  });

  // Control: el MISMO reparto de rangos da "completo" con un multiplicador y "incompleto"
  // con otro — si no cambiara, la cuenta no estaría comparando de verdad contra el total.
  it('el mismo reparto de rangos es completo con un total y no con otro', () => {
    const rangos = ['1º-4º', '5º-8º'];
    expect(coberturaDeRangos('8x', rangos)).toEqual({ cubiertas: 8, total: 8 });
    expect(coberturaDeRangos('10x', rangos)).toEqual({
      cubiertas: 8,
      total: 10,
    });
  });

  it('un rango suelto ("11º") cuenta como 1 repetición', () => {
    expect(coberturaDeRangos('1x', ['11º'])).toEqual({
      cubiertas: 1,
      total: 1,
    });
  });

  it('texto que no seas un rango (p. ej. "Nuevo rango" recién creado) cuenta como 0, no rompe', () => {
    expect(coberturaDeRangos('4x', ['Nuevo rango', '1º-2º'])).toEqual({
      cubiertas: 2,
      total: 4,
    });
  });

  it('un rango invertido ("4º-1º") no resta: cuenta 0, nunca un negativo', () => {
    expect(coberturaDeRangos('4x', ['4º-1º'])).toEqual({
      cubiertas: 0,
      total: 4,
    });
  });

  it('sin multiplicador (el nodo no repite) no hay total contra el que medir → null', () => {
    expect(coberturaDeRangos(undefined, ['1º-4º'])).toBeNull();
  });
});
