// «Carga de entrenamiento» del inicio: la serie, y las cuatro cifras que no existen.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PIEZA
//
// `TrainingLoadCard` está construida entera —leyenda de tres curvas, gráfico y fila de
// cifras— y salía vacía siempre. El mapper la construye desde `dto.trainingLoad`, y el
// backend declara ese campo como `{"nullable": true}` **sin forma**: está en el DTO y no
// dice qué manda. Un contrato sin forma no es un contrato.
//
// La serie sí existe, en `GET /api/v1/performance/summary`: `readiness`, puntos de
// `{date, neuromuscular, cardiovascular, metabolic}` — las tres curvas que la tarjeta pinta,
// con el mismo vocabulario.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE NO SE RELLENA
//
// El nodo `19681:28273` pone «Forma (CTL)», «Fatiga (ATL)», «Estado (TSB)» y «Ratio
// agudo/crónico»: los cuatro números del PMC. No hay ninguno — `readiness` es carga por
// sistema, que es otra medición. Rellenarlos con el último punto de cada curva sería meter
// un dato bajo el rótulo de otro, el mismo error que tenía «Carga» conteniendo kilómetros.
//
// El test vive en `tests/unit/` porque el `include` de vitest no cubre `components/**`.

import { describe, expect, it } from 'vitest';

import { PUNTOS_EN_EL_INICIO, cargaDelInicio } from '@/components/home/carga-del-home';

const punto = (date: string, n: number, c: number, m: number) => ({
  date,
  neuromuscular: n,
  cardiovascular: c,
  metabolic: m,
});

const SERIE = [
  punto('2026-03-09', -11.2, 4.5, -2.1),
  punto('2026-03-16', -8, 6, 0),
  punto('2026-03-23', -17.9, 12.5, 4.4),
];

type Resumen = Parameters<typeof cargaDelInicio>[0];
const resumen = (readiness = SERIE): Resumen => ({ readiness });

describe('«Carga de entrenamiento» del inicio', () => {
  it('las tres curvas salen de la serie de rendimiento', () => {
    const c = cargaDelInicio(resumen(), '6 semanas');
    expect(c?.neuromuscular).toEqual([-11.2, -8, -17.9]);
    expect(c?.cardiovascular).toEqual([4.5, 6, 12.5]);
    expect(c?.metabolic).toEqual([-2.1, 0, 4.4]);
    expect(c?.rangeLabel).toBe('6 semanas');
  });

  it('no se inventa ninguna de las cuatro cifras del nodo', () => {
    const c = cargaDelInicio(resumen(), '6 semanas');
    expect(c?.forma).toBeUndefined();
    expect(c?.fatiga).toBeUndefined();
    expect(c?.estado).toBeUndefined();
    expect(c?.ratio).toBeUndefined();
  });

  it('CONTROL · la serie se ORDENA por fecha, no se confía en el orden de llegada', () => {
    // El contrato no promete ningún orden. Una serie desordenada dibuja una curva que va y
    // vuelve en el tiempo, y eso no se ve como un error: se ve como ruido.
    const c = cargaDelInicio(resumen([SERIE[2], SERIE[0], SERIE[1]]), '6 semanas');
    expect(c?.neuromuscular).toEqual([-11.2, -8, -17.9]);
  });

  it('CONTROL · se corta por el FINAL: lo que interesa es lo reciente', () => {
    // Sin esto, un `.slice(0, N)` pasaría la prueba anterior y el gráfico enseñaría los
    // primeros puntos de la serie en vez de los últimos.
    const larga = Array.from({ length: PUNTOS_EN_EL_INICIO + 5 }, (_, i) =>
      punto(`2026-01-${String((i % 28) + 1).padStart(2, '0')}`, i, i, i),
    ).map((p, i) => ({
      ...p,
      date: `2026-0${1 + Math.floor(i / 28)}-${String((i % 28) + 1).padStart(2, '0')}`,
    }));

    const c = cargaDelInicio(resumen(larga), '6 semanas');
    expect(c?.neuromuscular).toHaveLength(PUNTOS_EN_EL_INICIO);
    // El último punto de la serie tiene que estar; el primero, no.
    expect(c?.neuromuscular.at(-1)).toBe(larga.length - 1);
    expect(c?.neuromuscular).not.toContain(0);
  });

  it('un solo punto NO es una curva', () => {
    expect(cargaDelInicio(resumen([SERIE[0]]), '6 semanas')).toBeUndefined();
  });

  it('CONTROL · sin serie no hay tarjeta, y la de vacío ya existe', () => {
    // La tarjeta tiene su propio estado vacío («Tu forma y tu fatiga, dibujadas»), que es
    // mejor que un gráfico plano. Devolver un objeto con arrays vacíos lo taparía.
    expect(cargaDelInicio(resumen([]), '6 semanas')).toBeUndefined();
    expect(cargaDelInicio(undefined, '6 semanas')).toBeUndefined();
  });
});
