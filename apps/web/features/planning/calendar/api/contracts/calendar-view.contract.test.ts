// Tests de contrato — calendar-view (GET activities/calendar, DTO ENRIQUECIDO TV-707).
// La respuesta es un ARRAY directo de CalendarEventHeader enriquecido (calendarId, block,
// load, durationMin, position + los 8 campos base). Los fixtures son la spec ejecutable.

import { describe, expect, it } from 'vitest';

import calendarViewByIdFx from '../mocks/fixtures/calendar-view-by-id.json';
import calendarViewFx from '../mocks/fixtures/calendar-view.json';
import { CalendarEventHeaderSchema, CalendarViewResponseSchema } from './calendar-view.contract';

describe('contrato calendar-view (enriquecido)', () => {
  it('el fixture calendar-view (array directo enriquecido) parsea', () => {
    expect(() => CalendarViewResponseSchema.parse(calendarViewFx)).not.toThrow();
  });

  it('todos los fixtures por calendario parsean', () => {
    for (const events of Object.values(calendarViewByIdFx as Record<string, unknown>)) {
      expect(() => CalendarViewResponseSchema.parse(events)).not.toThrow();
    }
  });

  it('rechaza una clave inesperada en CalendarEventHeader (strict muerde)', () => {
    const [first] = CalendarViewResponseSchema.parse(calendarViewFx);
    expect(() => CalendarEventHeaderSchema.parse({ ...first, __extra: 1 })).toThrow();
  });

  it('acepta subtitle null y rechaza la cabecera si subtitle está ausente', () => {
    const [first] = CalendarViewResponseSchema.parse(calendarViewFx);
    expect(() => CalendarEventHeaderSchema.parse({ ...first, subtitle: null })).not.toThrow();
    const { subtitle: _subtitle, ...sinSubtitle } = first!;
    expect(() => CalendarEventHeaderSchema.parse(sinSubtitle)).toThrow();
  });

  it('exige los campos enriquecidos (block, load, durationMin, position, calendarId)', () => {
    const [first] = CalendarViewResponseSchema.parse(calendarViewFx);
    for (const field of ['calendarId', 'block', 'load', 'durationMin', 'position'] as const) {
      const { [field]: _omit, ...rest } = first!;
      expect(() => CalendarEventHeaderSchema.parse(rest)).toThrow();
    }
  });

  it('rechaza un block fuera del enum', () => {
    const [first] = CalendarViewResponseSchema.parse(calendarViewFx);
    expect(() => CalendarEventHeaderSchema.parse({ ...first, block: 'otro' })).toThrow();
  });
});
