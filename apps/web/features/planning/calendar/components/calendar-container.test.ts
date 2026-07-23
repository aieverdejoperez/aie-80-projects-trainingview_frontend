// Tests de applyOptimisticMove (calendar-container) — regresión del crash de drag&drop:
// el matcher por prefijo ['planning','calendar'] alcanzaba también las cachés 'day' y
// 'summary' (objetos, no arrays) y el .map del updater lanzaba TypeError ANTES de
// encolar el movimiento. El updater debe tocar SOLO las listas y no romper con objetos.

import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import type { CalendarEventHeader } from '../api/contracts/calendar-view.contract';
import { applyOptimisticMove } from './calendar-container';

const listKey = [
  'planning',
  'calendar',
  { calendarId: 'c1', fromUtc: '2026-07-01T00:00:00Z', toUtc: '2026-07-31T23:59:59Z' },
] as const;
const dayKey = ['planning', 'calendar', 'day', { calendarId: 'c1', date: '2026-07-01' }] as const;
const summaryKey = ['planning', 'calendar', 'summary', { calendarId: 'c1' }] as const;

function makeEvent(overrides: Partial<CalendarEventHeader> = {}): CalendarEventHeader {
  return {
    eventId: 'ev1',
    startAtUtc: '2026-07-01T09:00:00Z',
    ...overrides,
  } as CalendarEventHeader;
}

describe('applyOptimisticMove', () => {
  it('mueve el evento en la caché de lista', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(listKey, [makeEvent(), makeEvent({ eventId: 'ev2' })]);

    applyOptimisticMove(queryClient, 'ev1', '2026-07-05');

    const list = queryClient.getQueryData<CalendarEventHeader[]>(listKey);
    expect(list?.find((ev) => ev.eventId === 'ev1')?.startAtUtc).toBe('2026-07-05T09:00:00Z');
    // Los demás eventos no se tocan.
    expect(list?.find((ev) => ev.eventId === 'ev2')?.startAtUtc).toBe('2026-07-01T09:00:00Z');
  });

  it('no crashea ni toca las cachés hermanas day/summary (objetos, no arrays)', () => {
    const queryClient = new QueryClient();
    const dayDetail = { date: '2026-07-01', sessions: [{ eventId: 'ev1' }] };
    const summary = { weeks: [{ load: 120 }] };
    queryClient.setQueryData(listKey, [makeEvent()]);
    queryClient.setQueryData(dayKey, dayDetail);
    queryClient.setQueryData(summaryKey, summary);

    // Antes del fix: TypeError (old.map is not a function) con el detalle de día cacheado.
    expect(() => applyOptimisticMove(queryClient, 'ev1', '2026-07-05')).not.toThrow();

    // Las cachés no-lista quedan intactas.
    expect(queryClient.getQueryData(dayKey)).toEqual(dayDetail);
    expect(queryClient.getQueryData(summaryKey)).toEqual(summary);
    // Y la lista sí se actualiza.
    const list = queryClient.getQueryData<CalendarEventHeader[]>(listKey);
    expect(list?.[0]?.startAtUtc).toBe('2026-07-05T09:00:00Z');
  });
});
