// Tests de contrato — calendars (GET /calendars, multi-calendario TV-707).
// La respuesta es un ARRAY directo de Calendar. El fixture es la spec ejecutable.

import { describe, expect, it } from 'vitest';

import calendarsFx from '../mocks/fixtures/calendars.json';
import { CalendarSchema, CalendarsResponseSchema } from './calendars.contract';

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
