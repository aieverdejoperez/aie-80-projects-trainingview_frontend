// Del resumen de rendimiento a la tarjeta «Tu rendimiento» del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PIEZA EXISTE, Y POR QUÉ VIVE EN `components/`
//
// `PerformanceCard` está construida entera —los cuatro bloques, la barra segmentada con la
// rampa de zonas, su tinta invariante— y no ha enseñado nunca nada: el mapper del inicio
// pone `performance: null` fijo, porque `HomeDashboardDto` no trae ningún campo de
// rendimiento. Medido: sus dieciséis claves son `achievements`, `activeSeason`,
// `challenges`, `coach`, `devices`, `feed`, `generatedAtUtc`, `messages`, `objectives`,
// `period`, `referenceDate`, `streak`, `todayActivities`, `trainingLoad`, `user` y `week`.
//
// Pero el dato SÍ existe, en otro sitio: `GET /api/v1/performance/summary` manda
// `zoneDistribution` y `bestEfforts`. Es el mismo caso que la tarjeta de mensajes.
//
// Vive en `components/` porque el guard B1 prohíbe que `features/home` importe de
// `features/performance`, con razón: son dos dominios. Igual que `mensajes-del-home.ts`.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE NO SE RELLENA, Y NO ES OLVIDO
//
// El Figma (`19681:28297`) dibuja además «Umbral actual (CSS)», «Último test» y «Próximo
// test». Barrido sobre `api-spec/app-api.json` el 29-08-2026: cero resultados para
// `threshold`, `css`, `ftp`, `lastTest` y `nextTest`. No hay de dónde sacarlos, y «Próximo
// test» presupone además una planificación de tests que el producto no tiene. Se dejan sin
// rellenar y la tarjeta no los pinta.

import type { HomePerformance } from '@/features/home';
import type { PerformanceSummaryResponse } from '@/features/performance';

/** Cuántas marcas caben en la fila sin que la tarjeta crezca. El Figma dibuja dos. */
export const MARCAS_EN_EL_INICIO = 2;

/**
 * El número de zona (1–5) que la tarjeta usa para elegir su color.
 *
 * El backend manda `id` («z1», «Z3»…) y un `colorVar`. La tarjeta del inicio pinta con su
 * propia rampa `--color-zone-1…5`, así que lo que necesita es el NÚMERO. Se saca del `id` y
 * no del orden del array: un reparto que llegue sin Z4 dejaría a Z5 pintada de Z4.
 */
function numeroDeZona(id: string): number | null {
  const n = Number.parseInt(id.replace(/\D/g, ''), 10);
  return Number.isFinite(n) && n >= 1 && n <= 5 ? n : null;
}

/** «1.500 m · 22:14» — distancia y mejor tiempo, que es lo que el Figma enseña. */
function marca(esfuerzo: { distance: string; bestTime: string }): string {
  return `${esfuerzo.distance} · ${esfuerzo.bestTime}`;
}

/**
 * La tarjeta del inicio, o `undefined` si no hay nada que enseñar.
 *
 * `undefined` y no un objeto vacío: la vista sólo pinta la tarjeta cuando hay
 * `dashboard.performance`, y una tarjeta con la cabecera y nada debajo es peor que ninguna.
 */
export function rendimientoDelInicio(
  // PIDE LOS DOS CAMPOS QUE LEE, no el resumen entero.
  //
  // `PerformanceSummaryResponse` tiene doce campos y esta pieza usa dos. Con el tipo
  // completo, cualquiera que quisiera probarla tenía que fabricar los otros diez o tapar el
  // hueco con un `as any` — y un `as any` en la puerta de una prueba es la puerta por la
  // que entra que la prueba deje de comprobar el tipo.
  resumen: Pick<PerformanceSummaryResponse, 'zoneDistribution' | 'bestEfforts'> | undefined,
  textos: {
    zonesLabel: string;
    marksLabel: string;
    note: (suave: number, duro: number) => string;
  },
): HomePerformance | undefined {
  if (!resumen) return undefined;

  const zonas = (resumen.zoneDistribution ?? [])
    .map((z) => {
      const zona = numeroDeZona(z.id);
      if (zona === null) return null;
      const pct = Math.max(0, Math.min(100, z.pct));
      // EL RÓTULO ES «Z1 38 %», como el Figma, y no el nombre que manda el backend.
      //
      // `label` llega como «Z1 · Easy»: en inglés, en una aplicación en español, y de
      // catorce caracteres dentro de un segmento que a veces mide el 3 % del ancho. El
      // Figma (`19681:28334`) pone zona y porcentaje, que es lo que cabe y lo que se
      // consulta de un vistazo. El nombre completo no se pierde: va al `title` de la vista.
      return { zone: zona, label: `Z${zona} ${pct} %`, name: z.label, pct };
    })
    .filter((z): z is { zone: number; label: string; name: string; pct: number } => z !== null);

  // Sin reparto por zonas no hay tarjeta: es su mitad de abajo entera, y las marcas solas
  // no justifican una tarjeta de ancho completo.
  if (zonas.length === 0) return undefined;

  // «polarizado: 73 % suave, 12 % duro». Suave es Z1–Z2 y duro Z4–Z5; Z3 no entra en
  // ninguno de los dos a propósito — es la franja intermedia, y meterla en «duro» haría
  // que un plan polarizado pareciera lo contrario.
  const suma = (zs: number[]) =>
    Math.round(zonas.filter((z) => zs.includes(z.zone)).reduce((t, z) => t + z.pct, 0));

  return {
    marksLabel: textos.marksLabel,
    marks: (resumen.bestEfforts ?? []).slice(0, MARCAS_EN_EL_INICIO).map(marca),
    zonesLabel: textos.zonesLabel,
    zonesNote: textos.note(suma([1, 2]), suma([4, 5])),
    zones: zonas,
    // Umbral y tests: no se rellenan. Ver la nota de arriba.
  };
}
