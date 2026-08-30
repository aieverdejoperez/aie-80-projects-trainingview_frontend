// Cómo se lee una liga: nombre de división, unidades y el día del recálculo.
//
// Mismo motivo que `reto.ts`: la tarjeta de la liga y su tabla completa formatean las
// MISMAS cifras, y copiar el formateo es cómo se acaba con la cabecera diciendo «512 km» y
// la tabla diciendo «512000» para la misma persona.

import type { LeagueDivision, LeagueMetric } from '../api/contracts/league.contract';
import { miles } from './numeros';

/** El nombre que se pinta. El contrato usa la clave; la pantalla, esto. */
export const NOMBRE_DIVISION: Record<LeagueDivision, string> = {
  bronce: 'Bronce',
  plata: 'Plata',
  oro: 'Oro',
  diamante: 'Diamante',
};

/** El token de color que ya existe para cada división (`--color-tier-*`). */
export const COLOR_DIVISION: Record<LeagueDivision, string> = {
  bronce: 'var(--color-tier-bronze)',
  plata: 'var(--color-tier-silver)',
  oro: 'var(--color-tier-gold)',
  diamante: 'var(--color-tier-diamond)',
};

/**
 * 512000 → «512 km» · 8848 (desnivel) → «8.848 m+» · 21 (días) → «21 días».
 *
 * `distance` y `elevation` llegan los dos EN METROS y no se pintan igual: 500 km de
 * kilometraje y 500 m de desnivel son cifras de escala distinta, y redondear el desnivel a
 * kilómetros lo borraría del todo.
 */
export function cantidadDeLiga(valor: number, metrica: LeagueMetric): string {
  if (metrica === 'days') return `${miles(valor)} ${valor === 1 ? 'día' : 'días'}`;
  if (metrica === 'elevation') return `${miles(Math.round(valor))} m+`;
  const km = valor / 1000;
  return `${miles(Number(km.toFixed(km >= 100 ? 0 : 1)))} km`;
}

export { miles };

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** 0 → «domingo», como `Date#getDay`. */
export function diaDeLaSemana(n: number): string {
  return DIAS[n] ?? 'domingo';
}
