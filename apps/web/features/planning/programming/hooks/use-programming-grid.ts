import type { ActivePlanResponse } from '../../seasons/api/contracts/plan-versions.contract';
import type { ProgrammingEvent } from '../api/contracts/programming-view.contract';
import type {
  ProgrammingDayCell,
  ProgrammingMonthGrid,
} from '../components/programming-view-props';
import { enrichWeeksWithCycles } from '../lib/programming-cycles';
import { toChip } from '../lib/programming-derive';
import type { SportPresentationResolver } from '../lib/sport-presentation';

const MAX_CHIPS_PER_DAY = 6;

function isoDate(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** Construye la grid de mes (6 semanas L→D) centrada en `anchor`, con eventos por día. */
export function useProgrammingGrid(
  anchor: Date,
  todayISO: string,
  selectedISO: string,
  eventsByDay: ReadonlyMap<string, ProgrammingEvent[]>,
  resolve: SportPresentationResolver,
  activePlan?: ActivePlanResponse | null,
): ProgrammingMonthGrid {
  const year = anchor.getUTCFullYear();
  const month = anchor.getUTCMonth();

  // Primer día del mes y arranque de la grid en lunes (L=1 … D=0→7).
  const first = new Date(Date.UTC(year, month, 1));
  const firstDow = (first.getUTCDay() + 6) % 7; // 0 = lunes
  const gridStart = new Date(first);
  gridStart.setUTCDate(first.getUTCDate() - firstDow);

  const weekdayLabels = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

  const baseWeeks: ProgrammingDayCell[][] = [];
  const cursor = new Date(gridStart);

  for (let w = 0; w < 6; w++) {
    const week: ProgrammingDayCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dateISO = isoDate(cursor);
      const dayEvents = eventsByDay.get(dateISO) ?? [];
      const chips = dayEvents.slice(0, MAX_CHIPS_PER_DAY).map((ev) => toChip(ev, resolve));

      week.push({
        dateISO,
        dayNumber: cursor.getUTCDate(),
        inCurrentMonth: cursor.getUTCMonth() === month,
        isToday: dateISO === todayISO,
        isSelected: dateISO === selectedISO,
        chips,
        overflowCount: Math.max(0, dayEvents.length - MAX_CHIPS_PER_DAY),
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    baseWeeks.push(week);
  }

  const weeks = enrichWeeksWithCycles(baseWeeks, activePlan);

  return { weekdayLabels, weeks };
}
