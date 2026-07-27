// Tests de handlers MSW — alta de actividad + catálogo de disciplinas (R12).
// El espejo debe cumplir SU PROPIO contrato: 201 con CalendarEventHeader completa y
// eventId uuid REAL (el mock viejo devolvía `act_…` y el Zod del FE lo rechazaba:
// ese es el bug que rompió el modal en beta), 400/404 con sobre {errorCode,
// errorMessage}, y disciplinas que parsean contra sports-disciplines.contract.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { CalendarEventSchema } from '../../../calendar/api/contracts/calendar-view.contract';
import { SportsDisciplinesResponseSchema } from '../contracts/sports-disciplines.contract';
import sportsDisciplinesFx from './fixtures/sports-disciplines.json';

const server = setupServer();

let calendarEvents: Array<{ eventId: string }>;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const activitiesModule = await import('./activities.handlers');
  const disciplinesModule = await import('./sports-disciplines.handlers');
  const sessionsModule = await import('../../../sessions/api/mocks/sessions.handlers');
  const calendarModule = await import('../../../calendar/api/mocks/calendar.handlers');
  calendarEvents = calendarModule.calendarEvents;
  server.use(
    ...activitiesModule.activitiesHandlers,
    ...disciplinesModule.sportsDisciplinesHandlers,
    ...sessionsModule.sessionsHandlers,
  );
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

const DISCIPLINE_ID = sportsDisciplinesFx[0]?.id as string;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const postActivity = (body: unknown) =>
  fetch('http://localhost/api/v1/activities', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

const validBody = () => ({
  sportDisciplineId: DISCIPLINE_ID,
  startAtUtc: '2026-07-27T09:00:00Z',
  durationMinutes: 45,
});

describe('MSW alta de actividad · POST /activities', () => {
  it('201 con la CalendarEventHeader completa, eventId uuid y estado planned', async () => {
    const response = await postActivity(validBody());
    expect(response.status).toBe(201);
    const json = await response.json();
    // El mock cumple su propio contrato: la respuesta ES una cabecera de calendario.
    expect(() => CalendarEventSchema.parse(json)).not.toThrow();
    expect(UUID_RE.test(json.eventId)).toBe(true);
    expect(json.sportDisciplineId).toBe(DISCIPLINE_ID);
    expect(json.scheduled).toBe(true);
    expect(json.durationMin).toBe(45);
    expect(json.status).toBe('planned');
    // Sin sessionId no hay snapshot: el evento va sin título (CA-ALTA-006).
    expect(json.title).toBeNull();
    // El evento queda en el store del calendario (visible en GET /activities/calendar).
    expect(calendarEvents.some((e) => e.eventId === json.eventId)).toBe(true);
  });

  it('201 con sessionId: el título del evento sale del snapshot de la sesión (CA-ALTA-002)', async () => {
    // La sesión se crea contra el propio mock (mismo flujo que el modal).
    const sessionResponse = await fetch('http://localhost/api/v1/training-sessions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        date: '2026-07-27',
        time: '09:00',
        seasonId: 'season-1',
        sportId: 'running',
        title: 'Serie 6×400 a CV',
      }),
    });
    expect(sessionResponse.status).toBe(201);
    const session = await sessionResponse.json();

    const response = await postActivity({ ...validBody(), sessionId: session.id });
    expect(response.status).toBe(201);
    const json = await response.json();
    expect(() => CalendarEventSchema.parse(json)).not.toThrow();
    expect(json.sessionId).toBe(session.id);
    expect(json.title).toBe('Serie 6×400 a CV');
  });

  it('400 validation_failed con durationMinutes 0 (CA-ALTA-005), sin crear nada', async () => {
    const before = calendarEvents.length;
    const response = await postActivity({ ...validBody(), durationMinutes: 0 });
    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.errorCode).toBe('validation_failed');
    expect(calendarEvents.length).toBe(before);
  });

  it('400 discipline_not_found con una disciplina fuera del catálogo (CA-ALTA-004)', async () => {
    const response = await postActivity({
      ...validBody(),
      sportDisciplineId: '00000000-0000-4000-8000-000000000000',
    });
    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.errorCode).toBe('discipline_not_found');
  });

  it('404 session_not_found con un sessionId inexistente (CA-ALTA-003), sin crear nada', async () => {
    const before = calendarEvents.length;
    const response = await postActivity({
      ...validBody(),
      sessionId: '11111111-2222-4333-8444-555555555555',
    });
    expect(response.status).toBe(404);
    const json = await response.json();
    expect(json.errorCode).toBe('session_not_found');
    expect(calendarEvents.length).toBe(before);
  });
});

describe('MSW catálogo de disciplinas · GET /sports-catalog/disciplines', () => {
  it('200 con 8 disciplinas que parsean contra el contrato (CA-ALTA-001)', async () => {
    const response = await fetch('http://localhost/api/v1/sports-catalog/disciplines');
    expect(response.status).toBe(200);
    const json = await response.json();
    const parsed = SportsDisciplinesResponseSchema.parse(json);
    expect(parsed.length).toBe(8);
    expect(parsed.every((d) => d.isActive)).toBe(true);
  });
});
