import { addDays, differenceInDays, format, parseISO } from 'date-fns';
import type {
  MacrocycleCreator,
  MesocycleCreator,
  MicrocycleCreator,
  PlanningCreator,
} from './api/contracts/planning-creator.contract';

export type CycleLevel = 'macro' | 'meso' | 'micro';

export interface CycleContext {
  macroId?: string;
  mesoId?: string;
}

/**
 * Ajuste de un DESCENDIENTE provocado en cascada por la mutación de su ancestro.
 *
 * El endpoint de calendario (`cycle-schedule/bulk`) solo mueve un nivel de
 * hermanos, así que los descendientes recortados viajan aparte, en su propio
 * PATCH, antes de confirmar el nivel mutado.
 */
export interface CascadeAdjustment {
  level: CycleLevel | 'plan';
  macroId?: string;
  mesoId?: string;
  cycleId?: string;
  start_date: string;
  end_date: string;
}

export type TimelineMutationResult =
  | {
      ok: true;
      planning: PlanningCreator;
      affectedIds: string[];
      /** Descendientes recortados al encoger un ancestro. Vacío en el caso normal. */
      cascades: CascadeAdjustment[];
    }
  | { ok: false; message: string };

export interface TimelineGap {
  start_date: string;
  end_date: string;
  days: number;
}

export type PlanningRangeFitResult =
  | { ok: true; planning: PlanningCreator }
  | { ok: false; message: string };

type Cycle = MacrocycleCreator | MesocycleCreator | MicrocycleCreator;

const isoDate = (date: Date) => format(date, 'yyyy-MM-dd');

function cycleHasChildren(cycle: Cycle): boolean {
  if ('mesocycles' in cycle) return cycle.mesocycles.length > 0;
  if ('microcycles' in cycle) return cycle.microcycles.length > 0;
  return cycle.days.some((day) => day.sessions.length > 0);
}

function childOutsideRange(cycle: Cycle, start: string, end: string): boolean {
  if ('mesocycles' in cycle) {
    return cycle.mesocycles.some((child) => child.start_date < start || child.end_date > end);
  }
  if ('microcycles' in cycle) {
    return cycle.microcycles.some((child) => child.start_date < start || child.end_date > end);
  }
  return cycle.days.some((day) => day.sessions.length > 0 && (day.date < start || day.date > end));
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

const nextDay = (date: string) => isoDate(addDays(parseISO(date), 1));
const previousDay = (date: string) => isoDate(addDays(parseISO(date), -1));
const inclusiveDays = (start: string, end: string) =>
  differenceInDays(parseISO(end), parseISO(start)) + 1;

function warning(level: CycleLevel, detail: string): TimelineMutationResult {
  const label = level === 'macro' ? 'macrociclo' : level === 'meso' ? 'mesociclo' : 'microciclo';
  return { ok: false, message: `No se puede ajustar el ${label}: ${detail}` };
}

function getScope(
  planning: PlanningCreator,
  level: CycleLevel,
  context: CycleContext,
): { parentStart: string; parentEnd: string; siblings: Cycle[] } | null {
  if (level === 'macro') {
    return {
      parentStart: planning.start_date,
      parentEnd: planning.end_date,
      siblings: planning.macrocycles,
    };
  }
  const macro = planning.macrocycles.find((candidate) => candidate.id === context.macroId);
  if (!macro) return null;
  if (level === 'meso') {
    return {
      parentStart: macro.start_date,
      parentEnd: macro.end_date,
      siblings: macro.mesocycles,
    };
  }
  const meso = macro.mesocycles.find((candidate) => candidate.id === context.mesoId);
  if (!meso) return null;
  return {
    parentStart: meso.start_date,
    parentEnd: meso.end_date,
    siblings: meso.microcycles,
  };
}

function replaceSiblings(
  planning: PlanningCreator,
  level: CycleLevel,
  context: CycleContext,
  siblings: Cycle[],
): PlanningCreator {
  const sorted = [...siblings].sort((left, right) =>
    left.start_date.localeCompare(right.start_date),
  );
  if (level === 'macro') {
    return { ...planning, macrocycles: sorted as MacrocycleCreator[] };
  }
  return {
    ...planning,
    macrocycles: planning.macrocycles.map((macro) => {
      if (macro.id !== context.macroId) return macro;
      if (level === 'meso') {
        return { ...macro, mesocycles: sorted as MesocycleCreator[] };
      }
      return {
        ...macro,
        mesocycles: macro.mesocycles.map((meso) =>
          meso.id === context.mesoId
            ? { ...meso, microcycles: sorted as MicrocycleCreator[] }
            : meso,
        ),
      };
    }),
  };
}

function buildMicroDays(start: string, end: string, existing: MicrocycleCreator['days'] = []) {
  const byDate = new Map(existing.map((day) => [day.date, day]));
  const days: MicrocycleCreator['days'] = [];
  for (let cursor = parseISO(start); cursor <= parseISO(end); cursor = addDays(cursor, 1)) {
    const date = isoDate(cursor);
    days.push(
      byDate.get(date) ?? {
        id: `day_${date}_${crypto.randomUUID()}`,
        date,
        name: '',
        notes: '',
        sessions: [],
      },
    );
  }
  return days;
}

function withRange(cycle: Cycle, start: string, end: string): Cycle {
  if ('days' in cycle) {
    return {
      ...cycle,
      start_date: start,
      end_date: end,
      days: buildMicroDays(start, end, cycle.days),
    };
  }
  return { ...cycle, start_date: start, end_date: end };
}

/**
 * Primera fecha en la que un ciclo puede terminar sin destruir nada de lo suyo.
 *
 * Un ciclo (macro/meso/micro) es un CONTENEDOR de tiempo: acortarlo es
 * inofensivo mientras sobreviva todo lo que hay dentro. Lo que no se puede
 * perder es (a) cada ciclo hijo —que necesita conservar al menos su día de
 * inicio— y (b) las sesiones, que son el trabajo real del entrenador.
 */
function earliestSafeEnd(cycle: Cycle): string {
  let limit = cycle.start_date;
  const atLeast = (date: string) => {
    if (date > limit) limit = date;
  };
  if ('mesocycles' in cycle) {
    for (const child of cycle.mesocycles) atLeast(earliestSafeEnd(child));
  } else if ('microcycles' in cycle) {
    for (const child of cycle.microcycles) atLeast(earliestSafeEnd(child));
  } else {
    for (const day of cycle.days) {
      if (day.sessions.length > 0) atLeast(day.date);
    }
  }
  return limit;
}

/**
 * Acorta un ciclo hasta `end` arrastrando en cascada a los descendientes que
 * sobresalgan. Requiere `end >= earliestSafeEnd(cycle)`: con esa precondición
 * ningún hijo desaparece ni se pierde ninguna sesión.
 */
function clipSubtree(
  cycle: Cycle,
  end: string,
  context: CycleContext,
): { cycle: Cycle; adjustments: CascadeAdjustment[] } {
  const adjustments: CascadeAdjustment[] = [];

  if ('mesocycles' in cycle) {
    const mesocycles = cycle.mesocycles.map((child) => {
      if (child.end_date <= end) return child;
      const clipped = clipSubtree(child, end, { macroId: cycle.id });
      adjustments.push(...clipped.adjustments, {
        level: 'meso',
        macroId: cycle.id,
        cycleId: child.id,
        start_date: child.start_date,
        end_date: end,
      });
      return clipped.cycle as MesocycleCreator;
    });
    return { cycle: { ...cycle, end_date: end, mesocycles }, adjustments };
  }

  if ('microcycles' in cycle) {
    const macroId = context.macroId ?? '';
    const microcycles = cycle.microcycles.map((child) => {
      if (child.end_date <= end) return child;
      adjustments.push({
        level: 'micro',
        macroId,
        mesoId: cycle.id,
        cycleId: child.id,
        start_date: child.start_date,
        end_date: end,
      });
      return withRange(child, child.start_date, end) as MicrocycleCreator;
    });
    return { cycle: { ...cycle, end_date: end, microcycles }, adjustments };
  }

  return { cycle: withRange(cycle, cycle.start_date, end), adjustments };
}

function newCycle(level: CycleLevel, index: number, start: string, end: string): Cycle {
  const id = crypto.randomUUID();
  if (level === 'macro') {
    return {
      id,
      name: `Macrociclo ${index + 1}`,
      start_date: start,
      end_date: end,
      objectives: [],
      mesocycles: [],
    };
  }
  if (level === 'meso') {
    return {
      id,
      name: `Mesociclo ${index + 1}`,
      type: 'preparation_general',
      start_date: start,
      end_date: end,
      objectives: [],
      microcycles: [],
    };
  }
  return {
    id,
    name: `Microciclo ${index + 1}`,
    focus: 'volume',
    notes: '',
    start_date: start,
    end_date: end,
    days: buildMicroDays(start, end),
  };
}

/**
 * Añade un ciclo al final del nivel pedido.
 *
 * Política: añadir un ciclo NUNCA se bloquea porque el hermano que toca el
 * límite del padre tenga contenido dentro. Si no queda tiempo libre, se le pide
 * sitio a ese hermano acortándolo —por la mitad si está vacío, o solo hasta
 * donde su propio contenido lo permita (`earliestSafeEnd`)— y sus
 * descendientes se recortan con él en cascada. Únicamente queda sin sitio el
 * caso en que el último día del padre ya está ocupado por contenido real.
 */
export function proposeCycleCreation(
  planning: PlanningCreator,
  level: CycleLevel,
  context: CycleContext = {},
): TimelineMutationResult {
  const scope = getScope(planning, level, context);
  if (!scope) return warning(level, 'no se ha encontrado su nivel padre.');

  const siblings = [...scope.siblings].sort((a, b) => a.start_date.localeCompare(b.start_date));
  const defaultDays = level === 'macro' ? 90 : level === 'meso' ? 28 : 7;

  let currentPlanning = planning;
  let cascades: CascadeAdjustment[] = [];
  const affectedIds: string[] = [];

  if (siblings.length === 0) {
    const start = scope.parentStart;
    const end = isoDate(addDays(parseISO(start), defaultDays - 1));

    if (end > scope.parentEnd) {
      const expansion = expandAncestors(currentPlanning, level, context, end);
      if (!expansion.ok) return expansion;
      currentPlanning = expansion.planning;
      cascades.push(...expansion.cascades);
      affectedIds.push(...expansion.affectedIds);
    }

    const created = newCycle(level, 0, start, end);
    affectedIds.push(created.id);
    return {
      ok: true,
      planning: replaceSiblings(currentPlanning, level, context, [created]),
      affectedIds,
      cascades,
    };
  }

  const last = siblings.reduce((latest, candidate) =>
    candidate.end_date > latest.end_date ? candidate : latest,
  );

  const start = nextDay(last.end_date);
  const end = isoDate(addDays(parseISO(start), defaultDays - 1));
  const replacements = [...siblings];

  if (end > scope.parentEnd) {
    const expansion = expandAncestors(currentPlanning, level, context, end);
    if (!expansion.ok) {
      // Fallback: recortamos el hermano para hacer hueco si no podemos expandir
      const safeEnd = earliestSafeEnd(last);
      if (safeEnd >= scope.parentEnd) {
        return warning(
          level,
          `«${last.name}» llega al límite y no queda ningún día libre que ceder sin perder su contenido.`,
        );
      }
      const duration = inclusiveDays(last.start_date, last.end_date);
      const halfEnd = isoDate(addDays(parseISO(last.start_date), Math.floor(duration / 2) - 1));
      const previousEnd = halfEnd > safeEnd ? halfEnd : safeEnd;
      const clipped = clipSubtree(last, previousEnd, context);
      const lastIndex = replacements.findIndex((candidate) => candidate.id === last.id);
      replacements[lastIndex] = clipped.cycle;
      cascades = clipped.adjustments;
      affectedIds.push(last.id);

      const created = newCycle(level, siblings.length, nextDay(previousEnd), scope.parentEnd);
      affectedIds.push(created.id);
      replacements.push(created);
      return {
        ok: true,
        planning: replaceSiblings(currentPlanning, level, context, replacements),
        affectedIds,
        cascades,
      };
    }
    currentPlanning = expansion.planning;
    cascades.push(...expansion.cascades);
    affectedIds.push(...expansion.affectedIds);
  }

  const created = newCycle(level, siblings.length, start, end);
  affectedIds.push(created.id);
  replacements.push(created);
  return {
    ok: true,
    planning: replaceSiblings(currentPlanning, level, context, replacements),
    affectedIds,
    cascades,
  };
}

function expandAncestors(
  planning: PlanningCreator,
  level: CycleLevel,
  context: CycleContext,
  newEnd: string,
): TimelineMutationResult {
  let currentPlanning = planning;
  const cascades: CascadeAdjustment[] = [];
  const affectedIds: string[] = [];

  if (level === 'micro') {
    const parentId = context.mesoId!;
    const updateParent = proposeCycleUpdate(
      currentPlanning,
      'meso',
      parentId,
      { end_date: newEnd },
      { macroId: context.macroId },
    );
    if (!updateParent.ok) return updateParent;
    currentPlanning = updateParent.planning;
    cascades.push(...updateParent.cascades);
    cascades.push({
      level: 'meso',
      macroId: context.macroId!,
      cycleId: parentId,
      start_date:
        currentPlanning.macrocycles
          .find((m) => m.id === context.macroId)
          ?.mesocycles.find((m) => m.id === parentId)?.start_date ?? '',
      end_date: newEnd,
    });
    affectedIds.push(...updateParent.affectedIds);
  } else if (level === 'meso') {
    const parentId = context.macroId!;
    const updateParent = proposeCycleUpdate(
      currentPlanning,
      'macro',
      parentId,
      { end_date: newEnd },
      {},
    );
    if (!updateParent.ok) return updateParent;
    currentPlanning = updateParent.planning;
    cascades.push(...updateParent.cascades);
    cascades.push({
      level: 'macro',
      cycleId: parentId,
      start_date: currentPlanning.macrocycles.find((m) => m.id === parentId)?.start_date ?? '',
      end_date: newEnd,
    });
    affectedIds.push(...updateParent.affectedIds);
  } else if (level === 'macro') {
    if (newEnd > currentPlanning.end_date) {
      return warning(
        'macro',
        'la planificación no puede superar el rango temporal de la temporada.',
      );
    }
  }

  return { ok: true, planning: currentPlanning, cascades, affectedIds };
}

/**
 * Repairs a locally persisted planning tree that predates the season-range rule.
 * It may shorten empty container time, but never removes a cycle or a session.
 */
export function fitPlanningWithinRange(
  planning: PlanningCreator,
  seasonStart: string,
  seasonEnd: string,
): PlanningRangeFitResult {
  if (planning.start_date < seasonStart) {
    return {
      ok: false,
      message: 'La planificación empieza antes que la temporada.',
    };
  }

  const macros: MacrocycleCreator[] = [];
  for (const macro of planning.macrocycles) {
    if (macro.start_date > seasonEnd) {
      return {
        ok: false,
        message: `«${macro.name}» empieza fuera de la temporada y debe reubicarse.`,
      };
    }
    if (macro.end_date <= seasonEnd) {
      macros.push(macro);
      continue;
    }
    if (earliestSafeEnd(macro) > seasonEnd) {
      return {
        ok: false,
        message: `«${macro.name}» contiene sesiones fuera de la temporada y no puede acortarse sin perderlas.`,
      };
    }
    macros.push(clipSubtree(macro, seasonEnd, {}).cycle as MacrocycleCreator);
  }

  return {
    ok: true,
    planning: {
      ...planning,
      end_date: planning.end_date > seasonEnd ? seasonEnd : planning.end_date,
      macrocycles: macros,
    },
  };
}

export function proposeCycleUpdate(
  planning: PlanningCreator,
  level: CycleLevel,
  cycleId: string,
  patch: Partial<MacrocycleCreator & MesocycleCreator & MicrocycleCreator>,
  context: CycleContext = {},
): TimelineMutationResult {
  let currentPlanning = planning;
  let scope = getScope(currentPlanning, level, context);
  if (!scope) return warning(level, 'no se ha encontrado su nivel padre.');

  const cascades: CascadeAdjustment[] = [];
  const affectedIds: string[] = [];

  const current = scope.siblings.find((candidate) => candidate.id === cycleId);
  if (!current) return warning(level, 'no se ha encontrado el nodo.');

  const start = typeof patch.start_date === 'string' ? patch.start_date : current.start_date;
  const end = typeof patch.end_date === 'string' ? patch.end_date : current.end_date;

  if (end > scope.parentEnd) {
    const expansion = expandAncestors(currentPlanning, level, context, end);
    if (!expansion.ok) return expansion;
    currentPlanning = expansion.planning;
    cascades.push(...expansion.cascades);
    affectedIds.push(...expansion.affectedIds);
    scope = getScope(currentPlanning, level, context)!;
  }

  if (start < scope.parentStart || start > end) {
    return warning(level, 'el rango debe ser válido y permanecer dentro de su padre.');
  }
  if (childOutsideRange(current, start, end)) {
    return warning(
      level,
      `el nuevo rango dejaría hijos de «${current.name}» fuera de sus límites.`,
    );
  }

  let updatedCurrent = {
    ...current,
    ...patch,
    start_date: start,
    end_date: end,
  } as Cycle;
  if ('days' in updatedCurrent) {
    updatedCurrent = {
      ...updatedCurrent,
      days: buildMicroDays(start, end, updatedCurrent.days),
    };
  }

  affectedIds.push(current.id);
  const replacements: Cycle[] = [];
  for (const sibling of scope.siblings) {
    if (sibling.id === cycleId) {
      replacements.push(updatedCurrent);
      continue;
    }
    if (!overlaps(start, end, sibling.start_date, sibling.end_date)) {
      replacements.push(sibling);
      continue;
    }
    if (cycleHasChildren(sibling)) {
      return warning(level, `«${sibling.name}» ocupa ese tiempo y contiene hijos.`);
    }

    let adjusted: Cycle;
    if (current.end_date < sibling.start_date && end < sibling.end_date) {
      adjusted = withRange(sibling, nextDay(end), sibling.end_date);
    } else if (current.start_date > sibling.end_date && start > sibling.start_date) {
      adjusted = withRange(sibling, sibling.start_date, previousDay(start));
    } else {
      return warning(level, `el cambio consumiría por completo o dividiría «${sibling.name}».`);
    }
    if (adjusted.start_date > adjusted.end_date) {
      return warning(level, `el cambio dejaría «${sibling.name}» sin duración.`);
    }
    affectedIds.push(sibling.id);
    replacements.push(adjusted);
  }

  return {
    ok: true,
    planning: replaceSiblings(currentPlanning, level, context, replacements),
    affectedIds,
    cascades,
  };
}

/**
 * Devuelve únicamente los huecos que quedan ENTRE dos ciclos hermanos.
 *
 * El tramo anterior al primer ciclo y el posterior al último NO son huecos: son
 * tiempo todavía sin planificar, que es el estado normal nada más crear una
 * planificación. Contarlos hacía que una temporada recién creada con un solo
 * macrociclo apareciese marcada con "huecos entre niveles" desde el minuto uno.
 */
export function findTimelineGaps(
  siblings: ReadonlyArray<Pick<Cycle, 'start_date' | 'end_date'>>,
): TimelineGap[] {
  const sorted = [...siblings].sort((left, right) =>
    left.start_date.localeCompare(right.start_date),
  );
  const gaps: TimelineGap[] = [];
  let cursor: string | null = null;
  for (const sibling of sorted) {
    if (cursor !== null && sibling.start_date > cursor) {
      const gapEnd = previousDay(sibling.start_date);
      gaps.push({
        start_date: cursor,
        end_date: gapEnd,
        days: inclusiveDays(cursor, gapEnd),
      });
    }
    const afterSibling = nextDay(sibling.end_date);
    if (cursor === null || afterSibling > cursor) cursor = afterSibling;
  }
  return gaps.filter((gap) => gap.days > 0);
}
