// Cómo se leen las cifras de la liga y de los retos.
//
// Estas seis pruebas cubren los tres fallos que la pantalla enseñó de verdad el 30-08-2026:
// el punto de los miles que no salía en cuatro cifras, el desnivel redondeado a kilómetros
// hasta desaparecer, y el par «0 m / 120 km» con dos unidades para la misma magnitud.

import { describe, expect, it } from 'vitest';

import { cantidadDeLiga, diaDeLaSemana, miles } from './liga';
import { cantidad } from './reto';

describe('miles', () => {
  it('agrupa también los números de CUATRO cifras', () => {
    // `toLocaleString('es-ES')` devuelve «1340» aquí, y el nodo pide «1.340». Es el fallo
    // que salió en pantalla: «4º de 1340» donde debía poner «4º de 1.340».
    expect(miles(1340)).toBe('1.340');
    expect(miles(1980)).toBe('1.980');
  });

  it('y los de cinco y seis, y deja en paz a los de tres', () => {
    expect(miles(12400)).toBe('12.400');
    expect(miles(1234567)).toBe('1.234.567');
    expect(miles(842)).toBe('842');
  });
});

describe('cantidadDeLiga', () => {
  it('el kilometraje sale en km', () => {
    expect(cantidadDeLiga(512000, 'distance')).toBe('512 km');
    expect(cantidadDeLiga(38000, 'distance')).toBe('38 km');
  });

  it('el DESNIVEL no se pasa a km, o desaparecería', () => {
    // 8.848 m de desnivel son un Everest. En kilómetros son «8,8», que no dice nada.
    expect(cantidadDeLiga(8848, 'elevation')).toBe('8.848 m+');
  });

  it('los días se cuentan en días, y en singular cuando toca', () => {
    expect(cantidadDeLiga(21, 'days')).toBe('21 días');
    expect(cantidadDeLiga(1, 'days')).toBe('1 día');
  });
});

describe('cantidad', () => {
  it('la referencia manda la escala de los DOS lados del par', () => {
    // Sin referencia, un reto recién creado escribía «0 m / 120 km».
    expect(cantidad(0, 'm', 120000)).toBe('0 km');
    expect(cantidad(120000, 'm')).toBe('120 km');
  });

  it('y sin referencia se comporta como siempre', () => {
    expect(cantidad(500, 'm')).toBe('500 m');
    expect(cantidad(200000, 'm')).toBe('200 km');
  });
});

describe('diaDeLaSemana', () => {
  it('0 es domingo, como `Date#getDay`', () => {
    expect(diaDeLaSemana(0)).toBe('domingo');
    expect(diaDeLaSemana(3)).toBe('miércoles');
  });
});
