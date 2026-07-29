// Tests de applyOptimisticMove (calendar-container) — regresión del crash de drag&drop:
// el matcher por prefijo ['planning','calendar'] alcanzaba también las cachés 'day' y
// 'summary' (objetos, no arrays) y el .map del updater lanzaba TypeError ANTES de
// encolar el movimiento. El updater debe tocar SOLO las listas y no romper con objetos.

import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '../api/contracts/calendar-view.contract';
import { applyOptimisticMove, calendarRangeForSeason } from './calendar-container';

const listKey = [
  'planning',
  'calendar',
  { fromUtc: '2026-07-01T00:00:00Z', toUtc: '2026-07-31T23:59:59Z' },
] as const;
const dayKey = ['planning', 'calendar', 'day', { date: '2026-07-01' }] as const;
const summaryKey = ['planning', 'calendar', 'summary', { seasonId: 's1' }] as const;

function makeEvent(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    eventId: 'ev1',
    startAtUtc: '2026-07-01T09:00:00Z',
    date: '2026-07-01',
    ...overrides,
  } as CalendarEvent;
}

describe('applyOptimisticMove', () => {
  it('mueve el evento en la caché de lista', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(listKey, [makeEvent(), makeEvent({ eventId: 'ev2' })]);

    applyOptimisticMove(queryClient, 'ev1', '2026-07-05');

    const list = queryClient.getQueryData<CalendarEvent[]>(listKey);
    const moved = list?.find((ev) => ev.eventId === 'ev1');
    expect(moved?.startAtUtc).toBe('2026-07-05T09:00:00Z');
    // ⭐ `date` viaja en el DTO real y es lo que usa la agrupación por día: si no se mueve
    // también, el evento salta de sitio en la UI y vuelve al día viejo al re-renderizar.
    expect(moved?.date).toBe('2026-07-05');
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
    const list = queryClient.getQueryData<CalendarEvent[]>(listKey);
    expect(list?.[0]?.startAtUtc).toBe('2026-07-05T09:00:00Z');
  });
});

describe('calendarRangeForSeason', () => {
  const visibleRange = {
    fromUtc: '2026-07-01T00:00:00.000Z',
    toUtc: '2026-08-08T00:00:00.000Z',
  };

  it('consulta toda la temporada aunque la vista activa sea mes o semana', () => {
    expect(
      calendarRangeForSeason(
        {
          id: 'season-1',
          name: 'Temporada 2026/27',
          start_date: '2026-07-29',
          end_date: '2027-01-24',
        },
        visibleRange,
      ),
    ).toEqual({
      fromUtc: '2026-07-29T00:00:00.000Z',
      toUtc: '2027-01-24T23:59:59.999Z',
    });
  });

  it('no inventa fechas si la temporada todavía no está hidratada', () => {
    expect(calendarRangeForSeason(undefined, visibleRange)).toEqual(visibleRange);
  });
});
