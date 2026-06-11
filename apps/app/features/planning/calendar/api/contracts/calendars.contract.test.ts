// Tests de contrato — calendars (GET /calendars, multi-calendario TV-707).
// La respuesta es un ARRAY directo de Calendar. El fixture es la spec ejecutable.

import { describe, expect, it } from 'vitest';

import calendarsFx from '../mocks/fixtures/calendars.json';
import {
  CalendarSchema,
  CalendarsResponseSchema,
  CreateCalendarRequestSchema,
  DeleteCalendarResponseSchema,
  UpdateCalendarRequestSchema,
} from './calendars.contract';

describe('contrato calendars', () => {
  it('el fixture calendars (array directo) parsea', () => {
    expect(() => CalendarsResponseSchema.parse(calendarsFx)).not.toThrow();
  });

  it('rechaza una clave inesperada (strict muerde)', () => {
    const [first] = CalendarsResponseSchema.parse(calendarsFx);
    expect(() => CalendarSchema.parse({ ...first, __extra: 1 })).toThrow();
  });

  it('exactamente un calendario es el default (invariante de negocio)', () => {
    const cals = CalendarsResponseSchema.parse(calendarsFx);
    expect(cals.filter((c) => c.isDefault)).toHaveLength(1);
  });

  it('description es nullable (null parsea, ausente lanza)', () => {
    const [first] = CalendarsResponseSchema.parse(calendarsFx);
    expect(() => CalendarSchema.parse({ ...first, description: null })).not.toThrow();
    const { description: _d, ...sinDesc } = first!;
    expect(() => CalendarSchema.parse(sinDesc)).toThrow();
  });
});

describe('contrato calendars · CRUD multi-calendario (TV-708)', () => {
  it('createCalendar acepta name (+ color opcional) y rechaza extras', () => {
    expect(() => CreateCalendarRequestSchema.parse({ name: 'Nuevo' })).not.toThrow();
    expect(() => CreateCalendarRequestSchema.parse({ name: 'Nuevo', color: 'info' })).not.toThrow();
    // name vacío lanza, calendarId/isDefault no son campos editables (strict muerde).
    expect(() => CreateCalendarRequestSchema.parse({ name: '' })).toThrow();
    expect(() => CreateCalendarRequestSchema.parse({})).toThrow();
    expect(() => CreateCalendarRequestSchema.parse({ name: 'X', isDefault: true })).toThrow();
  });

  it('updateCalendar acepta parcial (name y/o color) y rechaza extras', () => {
    expect(() => UpdateCalendarRequestSchema.parse({})).not.toThrow();
    expect(() => UpdateCalendarRequestSchema.parse({ name: 'Renombrado' })).not.toThrow();
    expect(() => UpdateCalendarRequestSchema.parse({ color: 'warning' })).not.toThrow();
    expect(() => UpdateCalendarRequestSchema.parse({ eventCount: 9 })).toThrow();
  });

  it('deleteCalendar response valida { ok: true }', () => {
    expect(() => DeleteCalendarResponseSchema.parse({ ok: true })).not.toThrow();
    expect(() => DeleteCalendarResponseSchema.parse({ ok: false })).toThrow();
  });

  it('la respuesta del POST (echo del mock) parsea como Calendar', () => {
    // Misma shape que produce el handler MSW del POST /calendars.
    const created = {
      calendarId: 'c0000000-0000-4000-8000-000000000004',
      name: 'Calendario 4',
      isDefault: false,
      description: null,
      color: 'neutral',
      eventCount: 0,
    };
    expect(() => CalendarSchema.parse(created)).not.toThrow();
  });
});
