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

export type TimelineMutationResult =
  | { ok: true; planning: PlanningCreator; affectedIds: string[] }
  | { ok: false; message: string };

export interface TimelineGap {
  start_date: string;
  end_date: string;
  days: number;
}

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

export function proposeCycleCreation(
  planning: PlanningCreator,
  level: CycleLevel,
  context: CycleContext = {},
): TimelineMutationResult {
  const scope = getScope(planning, level, context);
  if (!scope) return warning(level, 'no se ha encontrado su nivel padre.');

  const siblings = [...scope.siblings].sort((a, b) => a.start_date.localeCompare(b.start_date));
  if (siblings.length === 0) {
    const created = newCycle(level, 0, scope.parentStart, scope.parentEnd);
    return {
      ok: true,
      planning: replaceSiblings(planning, level, context, [created]),
      affectedIds: [created.id],
    };
  }

  const last = siblings.reduce((latest, candidate) =>
    candidate.end_date > latest.end_date ? candidate : latest,
  );
  let start = nextDay(last.end_date);
  const replacements = [...siblings];
  const affectedIds: string[] = [];

  if (last.end_date >= scope.parentEnd) {
    if (last.end_date > scope.parentEnd) {
      return warning(level, 'el último hermano excede el límite de su padre.');
    }
    if (cycleHasChildren(last)) {
      return warning(
        level,
        `el límite del padre está ocupado por «${last.name}» y contiene hijos.`,
      );
    }
    const duration = inclusiveDays(last.start_date, last.end_date);
    if (duration < 2) {
      return warning(level, `«${last.name}» no tiene duración suficiente para repartirla.`);
    }
    const firstDuration = Math.floor(duration / 2);
    const previousEnd = isoDate(addDays(parseISO(last.start_date), firstDuration - 1));
    start = nextDay(previousEnd);
    const lastIndex = replacements.findIndex((candidate) => candidate.id === last.id);
    replacements[lastIndex] = withRange(last, last.start_date, previousEnd);
    affectedIds.push(last.id);
  }

  const created = newCycle(level, siblings.length, start, scope.parentEnd);
  affectedIds.push(created.id);
  replacements.push(created);
  return {
    ok: true,
    planning: replaceSiblings(planning, level, context, replacements),
    affectedIds,
  };
}

export function proposeCycleUpdate(
  planning: PlanningCreator,
  level: CycleLevel,
  cycleId: string,
  patch: Partial<MacrocycleCreator & MesocycleCreator & MicrocycleCreator>,
  context: CycleContext = {},
): TimelineMutationResult {
  const scope = getScope(planning, level, context);
  if (!scope) return warning(level, 'no se ha encontrado su nivel padre.');
  const current = scope.siblings.find((candidate) => candidate.id === cycleId);
  if (!current) return warning(level, 'no se ha encontrado el nodo.');

  const start = typeof patch.start_date === 'string' ? patch.start_date : current.start_date;
  const end = typeof patch.end_date === 'string' ? patch.end_date : current.end_date;
  if (start < scope.parentStart || end > scope.parentEnd || start > end) {
    return warning(level, 'el rango debe ser válido y permanecer dentro de su padre.');
  }
  if (childOutsideRange(current, start, end)) {
    return warning(
      level,
      `el nuevo rango dejaría hijos de «${current.name}» fuera de sus límites.`,
    );
  }

  let updatedCurrent = { ...current, ...patch, start_date: start, end_date: end } as Cycle;
  if ('days' in updatedCurrent) {
    updatedCurrent = {
      ...updatedCurrent,
      days: buildMicroDays(start, end, updatedCurrent.days),
    };
  }

  const affectedIds = [current.id];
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
    planning: replaceSiblings(planning, level, context, replacements),
    affectedIds,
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
