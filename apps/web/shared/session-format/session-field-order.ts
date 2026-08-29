// ORDEN CANÓNICO de la información de una sesión de entrenamiento.
//
// No es una preferencia estética: es el orden en el que el entrenador ESCRIBE las
// sesiones. Está sacado literalmente de `ejemplos.txt` (20 sesiones reales de natación),
// donde cada línea sigue siempre la misma secuencia y omite lo que no aplica:
//
//   400m  | 200m Crol/100m Esp./100m Pull | Z1A |
//   8x100m                                | Z1A | d./20" |
//   6x50m | Tec                           | Z1A | d./20" | Aletas |
//   400m  | 200m Esp./200m Brz. | Suave   | Z1A |
//   8x100m                                | Z4A | d./30" | 1:25/100 |
//   8x50m | Sprint                        | Z5  | c./1'30" |
//   10x100m                               | Z3A | d./20" | Pull - Palas - Tuba |
//   Seco 10'                                                | Gomas |
//
// De ahí salen dos reglas duras:
//
// 1. EL ORDEN NO CAMBIA. Volumen → detalle → intención → zona → descanso → material →
//    ritmo. Un campo ausente NO desplaza a los demás: simplemente no se pinta.
//
// 2. LO QUE NO ESTÁ EN LA FUENTE NO ES UN CAMPO DE PLANIFICACIÓN. En las 20 sesiones no
//    aparece ni una sola vez FC, ni %Carga, ni RPE, ni potencia. Son datos de EJECUCIÓN
//    (los reporta el atleta o los calcula el sistema), y por eso no entran en el orden
//    de la prescripción. Meterlos en la tira obliga a rellenar con guiones, que es
//    exactamente lo que hoy pasa: "Distancia — · Ritmo — · FC —".
//
// El pie de sesión de la fuente da además el orden de los TOTALES:
//   **5.600 m · 13 min 10 s de pausa conocida.**
//   **1.200 m · 42 min de trabajo · 10 min de seco · 7 min 20 s de pausa conocida.**

/** Campos de una serie, en el orden en el que se escriben y se leen. */
export const SESSION_FIELD_ORDER = [
  /** `8×100 m`, `400 m`, `30'`, `6×2'`, `Seco 10'`. Siempre primero, siempre presente. */
  'volume',
  /** Composición o tipo de trabajo: `200 m Crol/100 m Esp.`, `Tec`, `Pies Crol`, `Estilos`. */
  'detail',
  /** Cómo se hace: `Suave`, `Prog`, `Sprint`, `Máx`. */
  'intent',
  /** `Z1`…`Z5`. */
  'zone',
  /** Descanso `d./20"` o salida cada `c./1'30"`. NO son lo mismo. */
  'rest',
  /** `Aletas`, `Tabla`, `Palas`, `Pull`, `Tuba`, `Gomas` y sus combinaciones con ` - `. */
  'gear',
  /** Ritmo objetivo, cuando se declara: `1:25/100`. */
  'pace',
] as const;

export type SessionField = (typeof SESSION_FIELD_ORDER)[number];

/** Rótulo de cada campo, con el vocabulario del entrenador. */
export const SESSION_FIELD_LABEL: Record<SessionField, string> = {
  volume: 'Volumen',
  detail: 'Detalle',
  intent: 'Intención',
  zone: 'Zona',
  rest: 'Descanso / salida',
  gear: 'Material',
  pace: 'Ritmo objetivo',
};

/** Totales de la sesión, en el orden del pie de `ejemplos.txt`. */
export const SESSION_TOTALS_ORDER = ['distance', 'workTime', 'dryland', 'rest'] as const;

export type SessionTotal = (typeof SESSION_TOTALS_ORDER)[number];

export const SESSION_TOTAL_LABEL: Record<SessionTotal, string> = {
  distance: 'Distancia',
  workTime: 'Trabajo',
  dryland: 'Seco',
  rest: 'Pausa',
};

/**
 * Métricas que NO son de prescripción y por tanto NO entran en la tira de una sesión
 * planificada. Se listan explícitamente para que quede por escrito por qué faltan y no
 * vuelvan a colarse "porque el hueco estaba libre".
 *
 * · `hr` deriva de la zona más el perfil del atleta.
 * · `rpe` lo reporta el atleta DESPUÉS de ejecutar; si se pudiera escribir en el plan,
 *   se destruiría la única métrica que valida si el plan funcionó.
 * · `load` y `power` son cálculos, no decisiones del entrenador.
 */
export const EXECUTION_ONLY_METRICS = ['hr', 'rpe', 'load', 'power'] as const;

export interface OrderedField<T> {
  field: SessionField;
  label: string;
  value: T;
}

/**
 * Ordena los campos presentes y DESCARTA los vacíos.
 *
 * Ésta es la función que arregla el problema de raíz: quien pinta una serie o una tira
 * de sesión no vuelve a decidir el orden ni a inventarse un guion para un hueco. Pasa lo
 * que tiene y recibe lo que se pinta, ya ordenado.
 *
 * Vacío es `undefined`, `null`, cadena en blanco y también los rellenos que se colaron
 * en su día (`—`, `-`, `n/a`): si llegan, se tratan como ausencia.
 */
export function orderSessionFields<T>(
  values: Partial<Record<SessionField, T | null | undefined>>,
): OrderedField<T>[] {
  const out: OrderedField<T>[] = [];
  for (const field of SESSION_FIELD_ORDER) {
    const value = values[field];
    if (value === undefined || value === null) continue;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed === '' || trimmed === '—' || trimmed === '-' || trimmed.toLowerCase() === 'n/a') {
        continue;
      }
    }
    out.push({ field, label: SESSION_FIELD_LABEL[field], value: value as T });
  }
  return out;
}

/** Igual que `orderSessionFields`, para los totales del pie de sesión. */
export function orderSessionTotals<T>(
  values: Partial<Record<SessionTotal, T | null | undefined>>,
): { field: SessionTotal; label: string; value: T }[] {
  const out: { field: SessionTotal; label: string; value: T }[] = [];
  for (const field of SESSION_TOTALS_ORDER) {
    const value = values[field];
    if (value === undefined || value === null) continue;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed === '' || trimmed === '—' || trimmed === '-') continue;
    }
    out.push({ field, label: SESSION_TOTAL_LABEL[field], value: value as T });
  }
  return out;
}
