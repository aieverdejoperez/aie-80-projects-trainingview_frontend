// Tests de la agregación EN CLIENTE del calendario.
//
// Esta es la lógica que sustituye a los nodos Day y Summary del backend (que no existen ni
// existirán) y al scope por `calendarId` (multi-calendario descartado). Si esto se rompe, la
// rejilla de mes y el sidebar del día se rompen con ella.

import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '../api/contracts/calendar-view.contract';
import {
  NO_SEASON_KEY,
  buildDayDetail,
  buildSeasonSummary,
  dedupeEvents,
  eventDateISO,
  eventStartInstant,
  eventsOfSeason,
  groupEventsByDay,
  groupEventsBySeason,
  toChipStatus,
} from './calendar-derive';

const SEASON_A = '2d580000-0000-4000-8000-000000000001';
const SEASON_B = '2d580000-0000-4000-8000-000000000002';

function makeEvent(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    eventId: '8f3a1c2e-4b5d-4e6f-9a0b-1c2d3e4f5a6b',
    userId: '11111111-1111-1111-1111-111111111111',
    seasonId: SEASON_A,
    sportDisciplineId: 'd15c0000-0000-4000-8000-000000000001',
    sessionPlanId: null,
    sessionId: null,
    sessionResultId: null,
    sourceModule: 'TrainingSession',
    eventType: 'ActivityScheduled',
    scheduled: true,
    startAtUtc: '2026-07-06T07:00:00+00:00',
    endAtUtc: '2026-07-06T08:00:00+00:00',
    date: '2026-07-06',
    durationMin: 60,
    title: 'Rodaje suave Z2',
    status: 'Scheduled',
    ...overrides,
  };
}

const labels = { weekdayLabel: 'LUNES', longDateLabel: '6 de julio' };
/**
 * Presentación fija para las pruebas de AGREGACIÓN (volumen, carga, semana): estos casos
 * no hablan de color, así que el deporte va con pictograma y sin color del catálogo.
 */
const genericSport = () => ({ sport: 'strength', sportColor: null }) as const;

describe('eventDateISO', () => {
  it('prioriza `date` sobre `startAtUtc`', () => {
    expect(eventDateISO(makeEvent({ date: '2026-07-09' }))).toBe('2026-07-09');
  });

  it('cae a `startAtUtc` cuando no hay `date`', () => {
    expect(eventDateISO(makeEvent({ date: null }))).toBe('2026-07-06');
  });

  it('devuelve null si el evento no tiene ni fecha ni instante (no se puede pintar)', () => {
    expect(eventDateISO(makeEvent({ date: null, startAtUtc: null, scheduled: false }))).toBeNull();
  });

  it('tolera un `date` serializado como datetime (formato no garantizado por el backend)', () => {
    expect(eventDateISO(makeEvent({ date: '2026-07-09T00:00:00Z' }))).toBe('2026-07-09');
  });
});

describe('eventStartInstant', () => {
  it('ancla a las 00:00Z del día un evento sin programar, para que siga siendo pintable', () => {
    const event = makeEvent({ scheduled: false, startAtUtc: null, date: '2026-07-09' });
    expect(eventStartInstant(event)).toBe('2026-07-09T00:00:00Z');
  });
});

describe('groupEventsByDay', () => {
  it('agrupa por día y ordena por hora de inicio dentro del día', () => {
    const tarde = makeEvent({ eventId: 'a', startAtUtc: '2026-07-06T18:00:00+00:00' });
    const manana = makeEvent({ eventId: 'b', startAtUtc: '2026-07-06T07:00:00+00:00' });
    const otroDia = makeEvent({ eventId: 'c', date: '2026-07-07' });

    const byDay = groupEventsByDay([tarde, manana, otroDia]);

    expect(byDay.get('2026-07-06')?.map((e) => e.eventId)).toEqual(['b', 'a']);
    expect(byDay.get('2026-07-07')?.map((e) => e.eventId)).toEqual(['c']);
  });

  it('descarta los eventos que no se pueden situar en ningún día', () => {
    const huerfano = makeEvent({ eventId: 'x', date: null, startAtUtc: null, scheduled: false });
    expect(groupEventsByDay([huerfano]).size).toBe(0);
  });
});

describe('groupEventsBySeason', () => {
  it('agrupa por seasonId y aparta los eventos sin temporada', () => {
    const a = makeEvent({ eventId: 'a', seasonId: SEASON_A });
    const b = makeEvent({ eventId: 'b', seasonId: SEASON_B });
    const sin = makeEvent({ eventId: 'c', seasonId: null });

    const bySeason = groupEventsBySeason([a, b, sin]);

    expect(bySeason.get(SEASON_A)?.map((e) => e.eventId)).toEqual(['a']);
    expect(bySeason.get(SEASON_B)?.map((e) => e.eventId)).toEqual(['b']);
    expect(bySeason.get(NO_SEASON_KEY)?.map((e) => e.eventId)).toEqual(['c']);
  });

  it('eventsOfSeason(null) devuelve los eventos sin temporada', () => {
    const sin = makeEvent({ eventId: 'c', seasonId: null });
    expect(eventsOfSeason([makeEvent(), sin], null).map((e) => e.eventId)).toEqual(['c']);
  });
});

describe('dedupeEvents', () => {
  it('elimina repetidos por eventId conservando el orden de llegada', () => {
    const list = dedupeEvents([
      makeEvent({ eventId: 'a' }),
      makeEvent({ eventId: 'b' }),
      makeEvent({ eventId: 'a' }),
    ]);
    expect(list.map((e) => e.eventId)).toEqual(['a', 'b']);
  });
});

describe('toChipStatus', () => {
  it('mapea los estados conocidos del backend', () => {
    expect(toChipStatus(makeEvent({ status: 'Completed' }))).toBe('completed');
    expect(toChipStatus(makeEvent({ status: 'skipped' }))).toBe('skipped');
    expect(toChipStatus(makeEvent({ status: 'Draft' }))).toBe('draft');
  });

  it('degrada a planned ante un estado desconocido (no puede tumbar la rejilla)', () => {
    expect(toChipStatus(makeEvent({ status: 'EstadoQueNadieHaVistoNunca' }))).toBe('planned');
  });

  it('un evento sin programar se pinta como borrador', () => {
    expect(toChipStatus(makeEvent({ status: 'Whatever', scheduled: false }))).toBe('draft');
  });
});

describe('buildDayDetail', () => {
  const byDay = groupEventsByDay([
    makeEvent({ eventId: 'a', durationMin: 60, startAtUtc: '2026-07-06T07:00:00+00:00' }),
    makeEvent({ eventId: 'b', durationMin: 90, startAtUtc: '2026-07-06T18:30:00+00:00' }),
    // Mismo lunes-domingo: alimenta el resumen de semana.
    makeEvent({ eventId: 'c', durationMin: 30, date: '2026-07-08', startAtUtc: null }),
  ]);

  it('suma el volumen del día y clasifica la carga por ese volumen', () => {
    const detail = buildDayDetail('2026-07-06', byDay, labels, genericSport);

    expect(detail.header.dayNumber).toBe(6);
    expect(detail.header.loadLevel).toBe('alta'); // 150 min
    // El rediseño de KPIs del calendario (91fdba87) cambió el juego de tres a seis y
    // sustituyó SESIONES por TSS, DISTANCIA, CALORÍAS y DESNIVEL.
    //
    // Los cuatro nuevos salen a CERO a propósito, no por un fallo de este cálculo: el DTO
    // real de GET /activities/calendar no trae ni carga ni distancia ni desnivel, y la
    // regla de honestidad del módulo dice que lo que el backend no manda no se inventa
    // (misma razón por la que `zones` va vacío). Este test afirma esa FORMA, NO afirma
    // que los ceros sean el comportamiento deseado: el día que el backend sirva esos
    // datos, el test debe cambiar con ellos.
    expect(detail.kpis).toEqual([
      { value: '2h 30m', label: 'VOLUMEN' },
      { value: '0', label: 'TSS' },
      { value: 'Alta', label: 'CARGA' },
      { value: '0 km', label: 'DISTANCIA' },
      { value: '0', label: 'CALORÍAS' },
      { value: '0 m', label: 'DESNIVEL' },
    ]);
  });

  it('lista las sesiones del día con su hora, ordenadas', () => {
    const detail = buildDayDetail('2026-07-06', byDay, labels, genericSport);
    expect(detail.sessions.map((s) => s.timeLabel)).toEqual(['07:00', '18:30']);
  });

  it('agrega la semana ISO completa del día seleccionado', () => {
    const detail = buildDayDetail('2026-07-06', byDay, labels, genericSport);
    // 2026-07-06 es lunes de la semana ISO 28; entran los 3 eventos (60+90+30).
    expect(detail.weekTitle).toBe('RESUMEN · SEMANA 28');
    expect(detail.weekStats).toEqual([
      { icon: 'calendar', label: 'DURACIÓN', value: '3h' },
      { icon: 'line', label: 'SESIONES', value: '3' },
    ]);
  });

  it('un día sin eventos devuelve un detalle coherente a cero, no null', () => {
    const detail = buildDayDetail('2026-07-07', groupEventsByDay([]), labels, genericSport);
    expect(detail.sessions).toEqual([]);
    expect(detail.header.loadLevel).toBe('baja');
  });

  it('⭐ NO inventa zonas ni estado de forma: el DTO real no los trae', () => {
    const detail = buildDayDetail('2026-07-06', byDay, labels, genericSport);
    expect(detail.zones).toEqual([]);
    expect(detail.form).toEqual({
      fitness: 0,
      fatigue: 0,
      freshness: 0,
      statusLabel: 'Sin datos de forma',
    });
  });
});

describe('buildSeasonSummary', () => {
  const events = [
    makeEvent({ eventId: 'a', seasonId: SEASON_A, durationMin: 90 }),
    makeEvent({ eventId: 'b', seasonId: SEASON_B, durationMin: 45 }),
    makeEvent({ eventId: 'c', seasonId: null, durationMin: 30 }),
  ];

  it('sin seasonId agrega todo el rango cargado', () => {
    const summary = buildSeasonSummary(events);
    expect(summary.totalSessions).toBe(3);
    expect(summary.volumeHours).toBe(2);
    expect(summary.volumeMinutes).toBe(45);
  });

  it('con seasonId acota a esa temporada', () => {
    const summary = buildSeasonSummary(events, SEASON_A);
    expect(summary.totalSessions).toBe(1);
    expect(summary.volumeHours).toBe(1);
    expect(summary.volumeMinutes).toBe(30);
  });

  it('⭐ distancia y carga media salen a cero: no existen en el DTO', () => {
    const summary = buildSeasonSummary(events);
    expect(summary.totalDistanceKm).toBe(0);
    expect(summary.averageLoad).toBe(0);
    expect(summary.sports).toEqual([]);
  });

  it('calcula el reparto informativo por deporte desde las disciplinas del catálogo', () => {
    const cyclingDiscipline = 'd15c0000-0000-4000-8000-000000000002';
    const summary = buildSeasonSummary(
      [
        makeEvent({ eventId: 'run', durationMin: 60 }),
        makeEvent({
          eventId: 'bike',
          durationMin: 120,
          sportDisciplineId: cyclingDiscipline,
        }),
      ],
      SEASON_A,
      (event) =>
        event.sportDisciplineId === cyclingDiscipline
          ? {
              sport: 'cycling',
              sportColor: '#7C3AED',
              sportId: 'sport-cycling',
              sportLabel: 'Ciclismo',
            }
          : {
              sport: 'running',
              sportColor: '#FF7A00',
              sportId: 'sport-running',
              sportLabel: 'Running',
            },
    );

    expect(summary.sports).toEqual([
      { sport: 'cycling', label: 'Ciclismo', color: '#7C3AED', percent: 67 },
      { sport: 'running', label: 'Running', color: '#FF7A00', percent: 33 },
    ]);
  });
});
