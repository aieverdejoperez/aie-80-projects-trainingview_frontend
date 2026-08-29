// El raíl de fases de la tarjeta «Temporada» del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PRUEBA
//
// El plan del proyecto tenía las fases apuntadas como BLOQUEADAS EN EL BACKEND: «sin ellas,
// el raíl segmentado del Figma no se puede pintar». Era falso — `MacrocycleDto` manda
// nombre y fechas, y viaja en `PlanningDto` — y la tarjeta llevaba meses con el raíl vacío
// por una causa que nadie había vuelto a medir.
//
// Vive en `tests/unit/` y no junto al fichero porque `vitest.config.mts` NO incluye
// `components/**`: una prueba puesta ahí no se ejecutaría nunca y saldría verde por ausencia.
//
// Cada bloque lleva su CONTROL, un caso que tiene que dar lo contrario.

import { describe, expect, it } from 'vitest';

import { fasesDeLaTemporada } from '@/components/home/fases-de-la-temporada';
import type { Macrocycle } from '@/features/planning/seasons';

function macro(name: string, start: string, end: string): Macrocycle {
  return {
    id: name,
    name,
    start_date: start,
    end_date: end,
    objectives: [],
    mesocycles: [],
  } as Macrocycle;
}

const PLAN = [
  macro('Prep. General', '2026-01-01', '2026-04-19'),
  macro('Prep. Específica', '2026-04-20', '2026-08-16'),
  macro('Competición', '2026-08-17', '2026-10-25'),
  macro('Transición', '2026-10-26', '2026-12-31'),
];

describe('fasesDeLaTemporada', () => {
  it('el ANCHO de cada fase sale de su duración, no de repartir a partes iguales', () => {
    // Es lo que distingue un raíl que informa de una fila de cajas: en este plan la primera
    // fase dura 109 días y la tercera 70. A partes iguales, el gráfico mentiría sobre el
    // plan.
    const r = fasesDeLaTemporada(PLAN, new Date('2026-09-01T10:00:00'));
    expect(r?.phases.map((p) => p.label)).toEqual([
      'Prep. General',
      'Prep. Específica',
      'Competición',
      'Transición',
    ]);
    expect(r?.phases[0]?.weight).toBe(109);
    expect(r?.phases[2]?.weight).toBe(70);
  });

  it('CONTROL · los pesos NO son todos iguales', () => {
    // Sin este control, una implementación que devolviese `weight: 1` para todas pasaría la
    // prueba de arriba si alguien relajara los números.
    const r = fasesDeLaTemporada(PLAN, new Date('2026-09-01T10:00:00'));
    const pesos = new Set(r?.phases.map((p) => p.weight));
    expect(pesos.size).toBeGreaterThan(1);
  });

  it('señala la fase en la que estamos HOY', () => {
    const r = fasesDeLaTemporada(PLAN, new Date('2026-09-01T10:00:00'));
    expect(r?.phaseIndex).toBe(2);
    expect(r?.phases[r.phaseIndex]?.label).toBe('Competición');
  });

  it('ordena por calendario aunque lleguen desordenadas', () => {
    const desordenado = [PLAN[3], PLAN[0], PLAN[2], PLAN[1]] as Macrocycle[];
    const r = fasesDeLaTemporada(desordenado, new Date('2026-09-01T10:00:00'));
    expect(r?.phases[0]?.label).toBe('Prep. General');
    expect(r?.phases[3]?.label).toBe('Transición');
    expect(r?.phaseIndex).toBe(2);
  });

  it('antes de empezar el plan señala la PRIMERA; después de acabarlo, la ÚLTIMA', () => {
    // El mapper clavaba `phaseIndex: 0` siempre. Con un plan terminado eso decía «estás en
    // Prep. General» a alguien que ya ha competido.
    const antes = fasesDeLaTemporada(PLAN, new Date('2025-06-01T10:00:00'));
    const despues = fasesDeLaTemporada(PLAN, new Date('2027-06-01T10:00:00'));
    expect(antes?.phaseIndex).toBe(0);
    expect(despues?.phaseIndex).toBe(3);
  });

  it('un hueco entre fases señala la que VIENE, no la primera', () => {
    const conHueco = [
      macro('A', '2026-01-01', '2026-03-31'),
      macro('B', '2026-06-01', '2026-08-31'),
    ];
    const r = fasesDeLaTemporada(conHueco, new Date('2026-05-01T10:00:00'));
    expect(r?.phaseIndex).toBe(1);
  });

  it('sin plan o sin macrociclos no devuelve nada, para que el raíl no se pinte', () => {
    expect(fasesDeLaTemporada(undefined)).toBeUndefined();
    expect(fasesDeLaTemporada([])).toBeUndefined();
  });

  it('una fase de UN día pesa 1, no 0: con 0 el segmento desaparecería sin avisar', () => {
    const r = fasesDeLaTemporada(
      [macro('Test', '2026-05-05', '2026-05-05')],
      new Date('2026-05-05T10:00:00'),
    );
    expect(r?.phases[0]?.weight).toBe(1);
  });

  it('«hoy» se calcula en hora LOCAL, no en UTC', () => {
    // A las 00:30 de Madrid en verano, `toISOString()` devuelve la fecha de AYER y la fase
    // saldría mal justo en el cambio de día. Es el mismo fallo que ya se corrigió en el
    // mapper del inicio.
    const medianoche = new Date('2026-08-17T00:30:00'); // local: 17-ago, en UTC: 16-ago
    const r = fasesDeLaTemporada(PLAN, medianoche);
    expect(r?.phases[r.phaseIndex]?.label).toBe('Competición');
  });
});
