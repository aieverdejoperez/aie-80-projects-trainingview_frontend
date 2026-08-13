// Tests de contrato — calendar-view (GET /activities/calendar).
//
// El contrato está alineado 1:1 con el DTO real de beta. Estos tests son la red que avisa si
// alguien vuelve a meter campos frontend-first (calendarId, block, load, position…) o se
// relaja la nulabilidad. El fixture es la spec ejecutable del mock.

import { describe, expect, it } from 'vitest';

import calendarViewFx from '../mocks/fixtures/calendar-view.json';
import {
  CalendarEventSchema,
  CalendarViewResponseSchema,
  toCalendarSearchParams,
} from './calendar-view.contract';

function firstEvent() {
  const [first] = CalendarViewResponseSchema.parse(calendarViewFx);
  if (!first) throw new Error('el fixture de calendario está vacío');
  return first;
}

describe('contrato calendar-view', () => {
  it('el fixture (array directo de eventos) parsea', () => {
    expect(() => CalendarViewResponseSchema.parse(calendarViewFx)).not.toThrow();
  });

  it('rechaza una clave inesperada (strict muerde)', () => {
    expect(() => CalendarEventSchema.parse({ ...firstEvent(), __extra: 1 })).toThrow();
  });

  it('⭐ RECHAZA calendarId: el multi-calendario está descartado y no viaja en el DTO', () => {
    expect(() =>
      CalendarEventSchema.parse({
        ...firstEvent(),
        calendarId: 'c0000000-0000-4000-8000-000000000001',
      }),
    ).toThrow();
  });

  it('⭐ rechaza los enriquecimientos frontend-first que el backend nunca implementó', () => {
    for (const extra of [
      { block: 'deportiva' },
      { load: 45 },
      { position: 0 },
      { sport: 'running' },
      { distanceKm: 8 },
      { volumeUnits: 100 },
      { subtitle: null },
    ]) {
      expect(() => CalendarEventSchema.parse({ ...firstEvent(), ...extra })).toThrow();
    }
  });

  it('exige los 16 campos del DTO real (ninguno es omitible)', () => {
    const event = firstEvent();
    const fields = Object.keys(event) as (keyof typeof event)[];
    expect(fields).toHaveLength(16);
    for (const field of fields) {
      const { [field]: _omit, ...rest } = event;
      expect(() => CalendarEventSchema.parse(rest)).toThrow();
    }
  });

  it('los campos opcionales del DTO son NULLABLE, no optional (los serializa .NET siempre)', () => {
    const nulled = {
      ...firstEvent(),
      seasonId: null,
      sessionPlanId: null,
      sessionId: null,
      sessionResultId: null,
      startAtUtc: null,
      endAtUtc: null,
      date: null,
      title: null,
    };
    expect(() => CalendarEventSchema.parse(nulled)).not.toThrow();
    // Pero omitirlos sigue lanzando: nullable ≠ optional.
    const { seasonId: _s, ...sinSeason } = nulled;
    expect(() => CalendarEventSchema.parse(sinSeason)).toThrow();
  });

  it('un evento sin programar (scheduled:false, sin instantes) parsea', () => {
    const unscheduled = {
      ...firstEvent(),
      scheduled: false,
      startAtUtc: null,
      endAtUtc: null,
    };
    expect(() => CalendarEventSchema.parse(unscheduled)).not.toThrow();
  });

  it('`status` es string libre: un estado nuevo del backend no rompe el parse', () => {
    expect(() =>
      CalendarEventSchema.parse({ ...firstEvent(), status: 'EstadoNuevo' }),
    ).not.toThrow();
  });

  it('el fixture cubre eventos con y sin temporada (agrupación por seasonId)', () => {
    const events = CalendarViewResponseSchema.parse(calendarViewFx);
    expect(events.some((e) => e.seasonId !== null)).toBe(true);
    expect(events.some((e) => e.seasonId === null)).toBe(true);
  });
});

describe('filtros del request', () => {
  it('manda solo fromUtc/toUtc cuando no hay filtros', () => {
    expect(
      toCalendarSearchParams({
        fromUtc: '2026-07-01T00:00:00Z',
        toUtc: '2026-07-31T00:00:00Z',
      }),
    ).toEqual({
      fromUtc: '2026-07-01T00:00:00Z',
      toUtc: '2026-07-31T00:00:00Z',
    });
  });

  it('añade seasonId, planificationId y hasSessionPlan cuando se informan', () => {
    expect(
      toCalendarSearchParams({
        fromUtc: 'a',
        toUtc: 'b',
        seasonId: 'season-1',
        planificationId: 'plan-1',
        hasSessionPlan: false,
      }),
    ).toEqual({
      fromUtc: 'a',
      toUtc: 'b',
      seasonId: 'season-1',
      planificationId: 'plan-1',
      // ⭐ `false` debe viajar: un `if (params.hasSessionPlan)` lo habría tragado.
      hasSessionPlan: 'false',
    });
  });
});
