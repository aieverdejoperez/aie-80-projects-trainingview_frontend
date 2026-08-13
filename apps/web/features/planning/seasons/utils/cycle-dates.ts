import { addDays, max, parseISO } from 'date-fns';

export const CYCLE_DEFAULTS = {
  MACRO_DAYS: 90,
  MESO_DAYS: 28,
  MICRO_DAYS: 7,
};

export function getNextMacroDates(planningStartDate: string, lastMacroEndDate?: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const pStart = parseISO(planningStartDate);
  pStart.setHours(0, 0, 0, 0);

  const startAnchor = lastMacroEndDate
    ? addDays(parseISO(lastMacroEndDate), 1)
    : max([today, pStart]);

  const end = addDays(startAnchor, CYCLE_DEFAULTS.MACRO_DAYS - 1);
  return { start: startAnchor, end };
}

export function getNextMesoDates(macroStartDate: string, lastMesoEndDate?: string) {
  const startAnchor = lastMesoEndDate
    ? addDays(parseISO(lastMesoEndDate), 1)
    : parseISO(macroStartDate);

  const end = addDays(startAnchor, CYCLE_DEFAULTS.MESO_DAYS - 1);
  return { start: startAnchor, end };
}

export function getNextMicroDates(mesoStartDate: string, lastMicroEndDate?: string) {
  const startAnchor = lastMicroEndDate
    ? addDays(parseISO(lastMicroEndDate), 1)
    : parseISO(mesoStartDate);

  const end = addDays(startAnchor, CYCLE_DEFAULTS.MICRO_DAYS - 1);
  return { start: startAnchor, end };
}
