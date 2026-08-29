// De los macrociclos del plan al raíl de fases de la tarjeta «Temporada» del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PIEZA EXISTE, Y POR QUÉ EL PLAN DECÍA QUE NO SE PODÍA
//
// La tarjeta está construida entera: `HomeSeasonSchema` declara `phases: [{label, weight}]`
// y `phaseIndex`, y `season-card.tsx` pinta el raíl segmentado del nodo `19681:28590`.
// Nunca ha enseñado ninguna fase porque `dashboard.mapper.ts` escribe `phases: []` y
// `phaseIndex: 0` a pelo.
//
// El plan del proyecto lo tenía apuntado como BLOQUEADO EN EL BACKEND, con estas palabras:
// «`activeSeason` no manda las FASES del macrociclo. Sin ellas, el raíl segmentado del Figma
// no se puede pintar». La primera mitad es cierta; la segunda no. Medido:
//
//   · `MacrocycleDto` existe y manda `name`, `start_date` y `end_date`, que es EXACTAMENTE
//     lo que el raíl necesita: cómo se llama cada fase y cuánto dura.
//   · Viaja dentro de `PlanningDto`, que sirve `GET season/{seasonId}/plan/active`.
//   · En el frontend ya está el contrato (`MacrocycleSchema`) y ya está el hook
//     (`useActivePlanQuery`), usados por el tablero de planificación.
//
// O sea: el dato no viaja por el DTO del inicio, que es otra cosa. Es el mismo caso que los
// mensajes, la próxima quedada y la comunidad, y se resuelve por la misma puerta — la capa
// de composición, porque B1 prohíbe que `features/home` importe de `features/planning`.

import type { HomeSeason } from '@/features/home';
import type { Macrocycle } from '@/features/planning/seasons';

/** Lo que la tarjeta necesita del plan: los segmentos y cuál es el de hoy. */
export interface FasesDeLaTemporada {
  phases: HomeSeason['phases'];
  phaseIndex: number;
}

/**
 * Los macrociclos del plan activo, como raíl de fases.
 *
 * El ANCHO de cada segmento sale de su DURACIÓN, no de repartir a partes iguales: las fases
 * no duran lo mismo —en el nodo, Base mide 111 px y Construcción 135— y un raíl equitativo
 * miente sobre el plan. Por eso `weight` son días.
 *
 * Devuelve `undefined` si no hay plan o no tiene macrociclos: la tarjeta ya sabe no pintar
 * el raíl cuando `phases` viene vacío, y así no se enciende una fila de cajas grises.
 */
export function fasesDeLaTemporada(
  macrociclos: readonly Macrocycle[] | undefined,
  hoy: Date = new Date(),
): FasesDeLaTemporada | undefined {
  if (!macrociclos || macrociclos.length === 0) return undefined;

  // En orden de calendario. El contrato no promete ninguno, y un raíl desordenado convierte
  // la línea del tiempo en un gráfico de barras sin eje.
  const enOrden = [...macrociclos].sort((a, b) => a.start_date.localeCompare(b.start_date));

  const phases = enOrden.map((m) => ({
    label: m.name,
    // Mínimo de 1: un macrociclo de un solo día es raro pero existe, y `weight` tiene que
    // ser positivo (lo exige el esquema). Con 0 el segmento desaparecería sin avisar.
    weight: Math.max(1, dias(m.start_date, m.end_date)),
  }));

  return { phases, phaseIndex: faseDeHoy(enOrden, hoy) };
}

/**
 * En qué fase estamos.
 *
 * Si hoy cae dentro de una, ésa. Si no cae en ninguna —hay hueco entre fases, o el plan
 * todavía no ha empezado, o ya terminó— se elige la más razonable en vez de caer siempre en
 * la primera, que es lo que hacía el `phaseIndex: 0` clavado del mapper: antes de empezar,
 * la primera; después de terminar, la última.
 */
function faseDeHoy(enOrden: readonly Macrocycle[], hoy: Date): number {
  const dia = iso(hoy);

  const dentro = enOrden.findIndex((m) => m.start_date <= dia && dia <= m.end_date);
  if (dentro >= 0) return dentro;

  const primera = enOrden[0];
  if (primera && dia < primera.start_date) return 0;

  const siguiente = enOrden.findIndex((m) => dia < m.start_date);
  return siguiente >= 0 ? siguiente : enOrden.length - 1;
}

/** Días que dura un tramo, extremos incluidos. */
function dias(desde: string, hasta: string): number {
  const a = Date.parse(`${desde}T00:00:00Z`);
  const b = Date.parse(`${hasta}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return 1;
  return Math.round((b - a) / 86_400_000) + 1;
}

/**
 * `AAAA-MM-DD` en hora LOCAL, no en UTC.
 *
 * `toISOString()` da la fecha en UTC: a las 01:00 de Madrid en verano devuelve la de ayer, y
 * la fase de hoy saldría mal justo en el cambio de día. Es el mismo fallo que ya se corrigió
 * en el mapper del inicio.
 */
function iso(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}
