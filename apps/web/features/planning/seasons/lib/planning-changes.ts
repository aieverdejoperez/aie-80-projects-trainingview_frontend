// QUÉ HAS CAMBIADO desde la última vez que guardaste.
//
// POR QUÉ EXISTE
//
// El aviso de salir con cambios sin guardar era el del navegador: un cuadro gris del
// sistema que dice «¿Seguro que quieres salir? Los cambios no se guardarán», sin decir
// CUÁLES. Con un plan de tres macrociclos y cuarenta sesiones eso no es una advertencia,
// es una ruleta: el entrenador no sabe si va a perder un nombre que retocó o media
// semana de trabajo, así que o guarda por miedo o cancela por miedo.
//
// Aquí se compara el plan GUARDADO con el que hay en pantalla y se cuenta lo que ha
// pasado en las palabras del producto: macrociclos, mesociclos, microciclos y sesiones.
//
// CÓMO SABE CUÁL ES EL GUARDADO. El store lleva historial de deshacer (`past`), y su
// entrada MÁS ANTIGUA es el estado del que se partió — es decir, el último guardado (o
// el cargado del servidor). No hace falta guardar una copia aparte que se pueda
// desincronizar: ya está ahí.
//
// LO QUE NO HACE: no intenta ser un diff exhaustivo. Renombrar un día o mover una sesión
// de sitio no se enumera; se cuentan las altas, las bajas y los renombrados de las cuatro
// entidades que el usuario reconoce. Un resumen que se lee en dos segundos vale más que
// un registro exacto que nadie mira.

import type { PlanningCreator } from '../api/contracts/planning-creator.contract';

/** Una línea del resumen: «2 microciclos nuevos». */
export interface PlanningChange {
  /** Para la clave de React y para poder ordenar por gravedad. */
  id: string;
  /** Añadido, quitado o renombrado. Decide el icono y el tono. */
  kind: 'added' | 'removed' | 'renamed';
  /** El texto ya montado, en singular o plural según el número. */
  label: string;
}

interface Counted {
  added: number;
  removed: number;
  renamed: number;
}

const EMPTY: Counted = { added: 0, removed: 0, renamed: 0 };

/** Cuenta altas, bajas y renombrados entre dos listas con `id` y `name`. */
function countEntities(
  before: ReadonlyArray<{ id: string; name?: string }>,
  after: ReadonlyArray<{ id: string; name?: string }>,
): Counted {
  const beforeById = new Map(before.map((e) => [e.id, e]));
  const afterById = new Map(after.map((e) => [e.id, e]));

  let added = 0;
  let renamed = 0;
  for (const [id, entity] of afterById) {
    const previous = beforeById.get(id);
    if (!previous) {
      added++;
    } else if ((previous.name ?? '') !== (entity.name ?? '')) {
      renamed++;
    }
  }
  let removed = 0;
  for (const id of beforeById.keys()) if (!afterById.has(id)) removed++;

  return { added, removed, renamed };
}

/** Aplana el plan a las cuatro listas que el usuario reconoce. */
function flatten(planning: PlanningCreator | null) {
  const macros = planning?.macrocycles ?? [];
  const mesos = macros.flatMap((macro) => macro.mesocycles ?? []);
  const micros = mesos.flatMap((meso) => meso.microcycles ?? []);
  const sessions = micros.flatMap((micro) =>
    (micro.days ?? []).flatMap((day) => day.sessions ?? []),
  );
  return { macros, mesos, micros, sessions };
}

/** Singular o plural, sin dejar «1 microciclos» por ahí. */
function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

const NOUNS = {
  macros: ['macrociclo', 'macrociclos'],
  mesos: ['mesociclo', 'mesociclos'],
  micros: ['microciclo', 'microciclos'],
  sessions: ['sesión', 'sesiones'],
} as const;

const VERBS = {
  added: ['nuevo', 'nuevos'],
  removed: ['borrado', 'borrados'],
  renamed: ['renombrado', 'renombrados'],
} as const;

/**
 * El resumen de lo que cambia entre el plan guardado y el actual.
 *
 * Devuelve `[]` cuando no hay nada que contar, así que quien lo llame puede usar la
 * longitud para decidir si merece la pena avisar.
 */
export function summarizePlanningChanges(
  saved: PlanningCreator | null,
  current: PlanningCreator | null,
): PlanningChange[] {
  if (!current) return [];

  const before = flatten(saved);
  const after = flatten(current);
  const changes: PlanningChange[] = [];

  // El orden es de mayor a menor: quien borra un macrociclo se lleva por delante todo lo
  // que cuelga de él, y eso tiene que leerse primero.
  for (const key of ['macros', 'mesos', 'micros', 'sessions'] as const) {
    const counted = saved ? countEntities(before[key], after[key]) : { ...EMPTY };
    for (const kind of ['added', 'removed', 'renamed'] as const) {
      const n = counted[kind];
      if (n === 0) continue;
      const [nounOne, nounMany] = NOUNS[key];
      const [verbOne, verbMany] = VERBS[kind];
      changes.push({
        id: `${key}-${kind}`,
        kind,
        // Las sesiones son femeninas: «1 sesión nueva», no «1 sesión nuevo».
        label:
          key === 'sessions'
            ? `${plural(n, nounOne, nounMany)} ${(n === 1 ? verbOne : verbMany).replace(/o$/, 'a')}`
            : `${plural(n, nounOne, nounMany)} ${n === 1 ? verbOne : verbMany}`,
      });
    }
  }

  // El nombre del plan es lo único que no cuelga de ninguna lista.
  if (saved && saved.name !== current.name) {
    changes.push({
      id: 'plan-renamed',
      kind: 'renamed',
      label: 'El nombre del plan',
    });
  }

  return changes;
}
