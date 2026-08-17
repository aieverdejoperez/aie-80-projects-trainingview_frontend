// Tests de applyOptimisticMove (programming-container) — regresión del crash de drag&drop:
// el matcher por prefijo ['planning','programming'] alcanzaba también las cachés 'day' y
// 'summary' (objetos, no arrays) y el .map del updater lanzaba TypeError ANTES de
// encolar el movimiento. El updater debe tocar SOLO las listas y no romper con objetos.

import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import type { ProgrammingEvent } from '../api/contracts/programming-view.contract';
import { programmingRangeForSeason } from '../lib/programming-derive';
import { applyOptimisticMove } from './programming-container';

const listKey = [
  'planning',
  'programming',
  { fromUtc: '2026-07-01T00:00:00Z', toUtc: '2026-07-31T23:59:59Z' },
] as const;
const dayKey = ['planning', 'programming', 'day', { date: '2026-07-01' }] as const;
const summaryKey = ['planning', 'programming', 'summary', { seasonId: 's1' }] as const;

function makeEvent(overrides: Partial<ProgrammingEvent> = {}): ProgrammingEvent {
  return {
    eventId: 'ev1',
    startAtUtc: '2026-07-01T09:00:00Z',
    date: '2026-07-01',
    ...overrides,
  } as ProgrammingEvent;
}

describe('applyOptimisticMove', () => {
  it('mueve el evento en la caché de lista', () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(listKey, [makeEvent(), makeEvent({ eventId: 'ev2' })]);

    applyOptimisticMove(queryClient, 'ev1', '2026-07-05');

    const list = queryClient.getQueryData<ProgrammingEvent[]>(listKey);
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
    const list = queryClient.getQueryData<ProgrammingEvent[]>(listKey);
    expect(list?.[0]?.startAtUtc).toBe('2026-07-05T09:00:00Z');
  });
});

describe('programmingRangeForSeason', () => {
  const visibleRange = {
    fromUtc: '2026-07-01T00:00:00.000Z',
    toUtc: '2026-08-08T00:00:00.000Z',
  };

  it('consulta toda la temporada aunque la vista activa sea mes o semana', () => {
    expect(
      programmingRangeForSeason(
        {
          id: 'season-1',
          name: 'Temporada 2026/27',
          start_date: '2026-07-29',
          end_date: '2027-01-24',
        },
        visibleRange,
      ),
    ).toEqual({
      // La temporada empieza el 29 de julio, pero la rejilla ya pinta el 1 de julio:
      // el rango se ESTIRA hasta el borde visible en vez de recortarse a la temporada.
      fromUtc: '2026-07-01T00:00:00.000Z',
      toUtc: '2027-01-24T23:59:59.999Z',
    });
  });

  // Regresión del bug reportado en beta (2026-07-31): en una temporada que empieza
  // DESPUÉS del mes que la rejilla está pintando, crear una sesión en un día visible
  // devolvía 201 y el evento no aparecía nunca — la query pedía solo el rango de la
  // temporada, así que el evento recién creado caía fuera de la ventana consultada.
  // No había error: el dato existía en la BD y la pantalla no lo pedía. La misma
  // ventana corta hacía "desaparecer" un chip arrastrado a un día fuera de temporada.
  it('cubre el mes visible aunque quede entero fuera de la temporada', () => {
    expect(
      programmingRangeForSeason(
        {
          id: 'season-2',
          name: 'QA repro 400',
          start_date: '2026-08-01',
          end_date: '2027-07-31',
        },
        {
          fromUtc: '2026-06-24T00:00:00.000Z',
          toUtc: '2026-08-08T00:00:00.000Z',
        },
      ),
    ).toEqual({
      fromUtc: '2026-06-24T00:00:00.000Z',
      toUtc: '2027-07-31T23:59:59.999Z',
    });
  });

  it('mantiene el rango de la temporada cuando ya contiene al mes visible', () => {
    expect(
      programmingRangeForSeason(
        {
          id: 'season-3',
          name: 'Temporada 2026',
          start_date: '2026-01-01',
          end_date: '2026-12-31',
        },
        visibleRange,
      ),
    ).toEqual({
      fromUtc: '2026-01-01T00:00:00.000Z',
      toUtc: '2026-12-31T23:59:59.999Z',
    });
  });

  // Temporada ABIERTA (sin fin), que es el estado por defecto desde 2026-07-31: conserva
  // el inicio, que sí se conoce, y por la derecha se queda con lo que la rejilla pinta.
  it('en una temporada sin fin usa su inicio y el borde visible como tope', () => {
    expect(
      programmingRangeForSeason(
        {
          id: 'season-abierta',
          name: 'Temporada abierta',
          start_date: '2026-03-01',
          end_date: null,
        },
        visibleRange,
      ),
    ).toEqual({
      fromUtc: '2026-03-01T00:00:00.000Z',
      toUtc: '2026-08-08T00:00:00.000Z',
    });
  });

  it('no inventa fechas si la temporada todavía no está hidratada', () => {
    expect(programmingRangeForSeason(undefined, visibleRange)).toEqual(visibleRange);
  });
});
