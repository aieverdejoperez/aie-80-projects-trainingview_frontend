// De la serie de rendimiento a la tarjeta «Carga de entrenamiento» del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PIEZA, Y POR QUÉ AQUÍ
//
// `TrainingLoadCard` está construida entera —leyenda de tres curvas, gráfico y fila de
// cifras— y sale vacía siempre. El mapper la construye desde `dto.trainingLoad`, y ese
// campo el backend lo declara como `{"nullable": true}` **sin forma**: está en el DTO, pero
// no dice qué manda. Un contrato sin forma no es un contrato.
//
// La serie sí existe, en `GET /api/v1/performance/summary`: `readiness`, trece puntos de
// `{date, neuromuscular, cardiovascular, metabolic}` — exactamente las tres curvas que la
// tarjeta pinta y con el mismo vocabulario.
//
// Vive en `components/` porque B1 prohíbe que `features/home` importe de
// `features/performance`. Mismo patrón que `rendimiento-del-home.ts` y `mensajes-del-home.ts`.
//
// ─────────────────────────────────────────────────────────────────────────────
// LAS CUATRO CIFRAS DEL NODO NO SE RELLENAN
//
// El nodo `19681:28273` escribe «Forma (CTL)», «Fatiga (ATL)», «Estado (TSB)» y «Ratio
// agudo/crónico». Son los cuatro números del PMC, y no hay ninguno: `readiness` es carga por
// sistema, que es otra medición. Rellenarlas con el último punto de cada curva sería meter
// un dato bajo el rótulo de otro — el mismo error que tenía «Carga» conteniendo kilómetros.
//
// El último punto de cada curva sí se enseña, pero **donde le corresponde**: pegado al
// rótulo de su propia curva en la leyenda.

import type { HomeTrainingLoad } from '@/features/home';
import type { PerformanceSummaryResponse } from '@/features/performance';

/**
 * Cuántos puntos entran en el gráfico del inicio.
 *
 * El nodo dibuja seis semanas. Con la serie diaria completa, el gráfico del inicio —que
 * mide 130 px de alto en una tarjeta compartida— se convierte en una maraña; y el detalle
 * está a un clic, en Performance.
 */
export const PUNTOS_EN_EL_INICIO = 42;

export function cargaDelInicio(
  // Pide los campos que lee, no el resumen entero: ver la nota en `rendimiento-del-home.ts`.
  resumen: Pick<PerformanceSummaryResponse, 'readiness'> | undefined,
  rangeLabel: string,
): HomeTrainingLoad | undefined {
  const puntos = resumen?.readiness ?? [];
  // Un solo punto no es una curva: dos son el mínimo para que el gráfico signifique algo.
  if (puntos.length < 2) return undefined;

  // Se ordenan por fecha y se cortan por el FINAL: lo que interesa es lo reciente, y el
  // contrato no promete ningún orden de llegada.
  const serie = [...puntos]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-PUNTOS_EN_EL_INICIO);

  return {
    rangeLabel,
    neuromuscular: serie.map((p) => p.neuromuscular),
    cardiovascular: serie.map((p) => p.cardiovascular),
    metabolic: serie.map((p) => p.metabolic),
    // forma / fatiga / estado / ratio: no se rellenan. Ver la nota de arriba.
  };
}
