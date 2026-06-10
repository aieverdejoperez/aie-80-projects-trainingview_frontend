// Tests de contrato — calendar-summary (GET /calendars/{id}/summary, TV-707).
// Los totales deben CUADRAR con el desglose byBlock (invariante de negocio que el
// backend garantiza; el fixture lo respeta).

import { describe, expect, it } from 'vitest';

import calendarSummaryByIdFx from '../mocks/fixtures/calendar-summary-by-id.json';
import calendarSummaryFx from '../mocks/fixtures/calendar-summary.json';
import { CalendarSummaryResponseSchema } from './calendar-summary.contract';

describe('contrato calendar-summary', () => {
  it('el fixture summary parsea', () => {
    expect(() => CalendarSummaryResponseSchema.parse(calendarSummaryFx)).not.toThrow();
  });

  it('todos los fixtures de summary por calendario parsean', () => {
    for (const summary of Object.values(calendarSummaryByIdFx as Record<string, unknown>)) {
      expect(() => CalendarSummaryResponseSchema.parse(summary)).not.toThrow();
    }
  });

  it('rechaza una clave inesperada (strict muerde)', () => {
    const parsed = CalendarSummaryResponseSchema.parse(calendarSummaryFx);
    expect(() => CalendarSummaryResponseSchema.parse({ ...parsed, __extra: 1 })).toThrow();
  });

  it('los totales cuadran con la suma de byBlock', () => {
    const all = [
      CalendarSummaryResponseSchema.parse(calendarSummaryFx),
      ...Object.values(calendarSummaryByIdFx as Record<string, unknown>).map((s) =>
        CalendarSummaryResponseSchema.parse(s),
      ),
    ];
    for (const s of all) {
      expect(s.volume).toBe(s.byBlock.reduce((acc, b) => acc + b.volume, 0));
      expect(s.totalTimeMin).toBe(s.byBlock.reduce((acc, b) => acc + b.totalTimeMin, 0));
      expect(s.totalLoad).toBe(s.byBlock.reduce((acc, b) => acc + b.totalLoad, 0));
    }
  });
});
