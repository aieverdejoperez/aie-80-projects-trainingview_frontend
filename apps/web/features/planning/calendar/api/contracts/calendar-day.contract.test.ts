// Tests de contrato — calendar-day (GET /calendars/{id}/days/{date}, Figma 16893-16509).
// El fixture del día por defecto (2026-06-18) y los fixtures por fecha son la spec
// ejecutable del sidebar de detalle del día. strict-by-default: claves extra mordidas.

import { describe, expect, it } from 'vitest';

import calendarDayByDateFx from '../mocks/fixtures/calendar-day-by-date.json';
import calendarDayFx from '../mocks/fixtures/calendar-day.json';
import { CalendarDayResponseSchema } from './calendar-day.contract';

describe('contrato calendar-day (detalle del día)', () => {
  it('el fixture del día por defecto parsea', () => {
    expect(() => CalendarDayResponseSchema.parse(calendarDayFx)).not.toThrow();
  });

  it('todos los fixtures de día por fecha parsean', () => {
    for (const day of Object.values(calendarDayByDateFx as Record<string, unknown>)) {
      expect(() => CalendarDayResponseSchema.parse(day)).not.toThrow();
    }
  });

  it('rechaza una clave inesperada (strict muerde)', () => {
    const parsed = CalendarDayResponseSchema.parse(calendarDayFx);
    expect(() => CalendarDayResponseSchema.parse({ ...parsed, __extra: 1 })).toThrow();
  });

  it('rechaza un loadLevel fuera del enum', () => {
    const parsed = CalendarDayResponseSchema.parse(calendarDayFx);
    expect(() => CalendarDayResponseSchema.parse({ ...parsed, loadLevel: 'extrema' })).toThrow();
  });

  it('rechaza una fecha mal formada', () => {
    const parsed = CalendarDayResponseSchema.parse(calendarDayFx);
    expect(() => CalendarDayResponseSchema.parse({ ...parsed, date: '18/06/2026' })).toThrow();
  });

  it('acepta una sesión sin `exercises` (campo opcional)', () => {
    const parsed = CalendarDayResponseSchema.parse(calendarDayFx);
    const noExercises = parsed.sessions.find((s) => s.exercises === undefined);
    expect(noExercises).toBeDefined();
  });

  it('exige las 5 zonas de intensidad', () => {
    const parsed = CalendarDayResponseSchema.parse(calendarDayFx);
    const { z5Min: _z5, ...zones } = parsed.zones;
    expect(() => CalendarDayResponseSchema.parse({ ...parsed, zones })).toThrow();
  });
});
