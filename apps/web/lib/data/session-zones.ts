// Reparto de ZONAS de una sesión — FUENTE ÚNICA.
//
// Por qué existe: la tira-resumen calculaba el reparto leyendo `block.intensity`, un campo
// suelto con UNA zona por bloque escrita a mano en el fixture. Eso tenía tres problemas, y
// los tres se veían:
//
//  1. MENTÍA. Un bloque principal con series en Z1, Z2 y Z3 se contaba entero como "Z2"
//     porque alguien puso `intensity: 'Z2'` en el bloque. La barra decía una cosa y las
//     filas de debajo otra.
//  2. SE ROMPÍA AL TOCAR EL DATO. En cuanto el fixture dejó de traer `intensity` —porque
//     era un dato inventado que el entrenador nunca escribió— la barra desapareció entera.
//     Un resumen que depende de un campo redundante se cae solo.
//  3. MEDÍA EN MINUTOS lo que sólo sabemos en metros: `duration_min` también era un número
//     a mano por bloque.
//
// Aquí el reparto sale de los NODOS, que es donde el entrenador escribe la zona de verdad,
// y se pesa en METROS, que es lo único que la sesión declara de forma fiable.
//
// LO QUE NO TIENE ZONA CUENTA. Se devuelve aparte (`unzoned`) en vez de repartirlo entre
// las zonas conocidas o esconderlo: dos tercios de sesión sin zona asignada es justo lo
// que el entrenador necesita ver antes de mandarla.

import type { V6ExerciseNode } from './session-editor-types';
import { computeTotalMeters, parseMeters } from './session-volume';

export interface ZoneShare {
  /** 1-5. El vocabulario de la app son cinco zonas. */
  zone: number;
  metres: number;
}

export interface ZoneDistribution {
  shares: ZoneShare[];
  /** Metros de la sesión sin zona declarada. */
  unzoned: number;
  total: number;
}

/** "Z3", "z3b", "Z2-Z4" → 3 / 2. Cualquier otra cosa → null. */
export function zoneNumber(zone: string | undefined): number | null {
  const digits = String(zone ?? '').replace(/\D/g, '');
  if (!digits) return null;
  const value = Number(digits[0]);
  return value >= 1 && value <= 5 ? value : null;
}

/**
 * Cuántas repeticiones abarca el rótulo de una variante: `1º-4º` → 4, `5º-10º` → 6,
 * `11º-12º` → 2, `3º` → 1.
 *
 * Es lo que permite repartir EXACTO el volumen del padre entre sus variantes: 12×100m con
 * rangos 1-4 / 5-10 / 11-12 da 400 m en Z1, 600 en Z2 y 200 en Z3, y los tres suman los
 * 1.200 del bloque. Sin esto habría que repartir a partes iguales, que es inventar.
 *
 * Devuelve `null` cuando el rótulo no es un rango: entonces no se afirma nada.
 */
export function parseRepSpan(label: string | undefined): number | null {
  if (!label) return null;
  const limpio = label.replace(/[[\]]/g, '').trim();
  const rango = limpio.match(/^(\d+)\s*[ºo°]?\s*-\s*(\d+)\s*[ºo°]?$/);
  if (rango) {
    const desde = Number(rango[1]);
    const hasta = Number(rango[2]);
    if (hasta >= desde) return hasta - desde + 1;
    return null;
  }
  const suelto = limpio.match(/^(\d+)\s*[ºo°]?$/);
  return suelto ? 1 : null;
}

/** Variantes de un nodo: las que declaran zona y llevan un rango de repeticiones. */
function variantesConZona(node: V6ExerciseNode): V6ExerciseNode[] {
  const hijos = node.children ?? [];
  const directas = hijos.filter((h) => h.zone && parseRepSpan(h.text) !== null);
  if (directas.length > 0) return directas;
  // Las variaciones cuelgan a veces de un nodo `info Variación` intermedio.
  return hijos.flatMap((h) =>
    h.kind === 'info'
      ? (h.children ?? []).filter((n) => n.zone && parseRepSpan(n.text) !== null)
      : [],
  );
}

function acumular(node: V6ExerciseNode, porZona: Map<number, number>): number {
  const total = computeTotalMeters(node);
  if (total === 0) return 0;

  // 1. Zona propia: manda sobre todo lo que cuelgue.
  const propia = zoneNumber(node.zone);
  if (propia !== null) {
    porZona.set(propia, (porZona.get(propia) ?? 0) + total);
    return total;
  }

  // 2. Variantes por repetición: reparto exacto por rango.
  const variantes = variantesConZona(node);
  const unidad = parseMeters(node.volume);
  if (variantes.length > 0 && unidad > 0) {
    let repartido = 0;
    for (const variante of variantes) {
      const zona = zoneNumber(variante.zone);
      const reps = parseRepSpan(variante.text);
      if (zona === null || reps === null) continue;
      const metros = reps * unidad;
      porZona.set(zona, (porZona.get(zona) ?? 0) + metros);
      repartido += metros;
    }
    // Lo que los rangos no cubren queda sin zona: no se fuerza a cuadrar.
    return Math.min(repartido, total);
  }

  // 3. Hacia abajo. Un nodo con volumen propio Y descendencia es un total, no una suma
  //    (misma regla que `computeTotalMeters`), así que sólo se baja cuando no lo tiene.
  if (parseMeters(node.volume) === 0) {
    let zonados = 0;
    for (const hijo of node.children ?? []) zonados += acumular(hijo, porZona);
    return zonados;
  }

  return 0;
}

/** Reparto de metros por zona de una sesión entera. */
export function zoneDistribution(nodes: ReadonlyArray<V6ExerciseNode>): ZoneDistribution {
  const porZona = new Map<number, number>();
  let total = 0;
  let zonados = 0;

  for (const node of nodes) {
    total += computeTotalMeters(node);
    zonados += acumular(node, porZona);
  }

  const shares = [...porZona.entries()]
    .filter(([, metres]) => metres > 0)
    .sort(([a], [b]) => a - b)
    .map(([zone, metres]) => ({ zone, metres }));

  return { shares, unzoned: Math.max(0, total - zonados), total };
}
