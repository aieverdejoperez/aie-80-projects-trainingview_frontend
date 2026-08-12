// Los handlers MSW son el espejo del backend real (R11): si aquí se cuela un null
// donde el contrato espera ausencia, o un 409 sale como 400, el editor se comporta
// distinto contra mock y contra beta. Esta suite fija ese comportamiento.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();
const API = 'http://localhost/api/v1';

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = API;
  const { sessionsHandlers } = await import('./sessions.handlers');
  server.use(...sessionsHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

async function post(body: unknown) {
  return fetch(`${API}/training-sessions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function patch(id: string, body: unknown) {
  return fetch(`${API}/training-sessions/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

const validBody = {
  date: '2026-08-01',
  time: '07:30',
  seasonId: 'tri-2024',
  sportId: 'running',
};

describe('POST training-sessions', () => {
  it('responde 201 con el recurso entero, en draft y sin bloques', async () => {
    const response = await post(validBody);
    expect(response.status).toBe(201);
    const created = await response.json();
    expect(created.id).toBeTruthy();
    expect(created.status).toBe('planned');
    expect(created.blocks).toEqual([]);
    expect(created.chat).toEqual([]);
    expect(created.dirty).toBe(false);
  });

  it('OMITE los campos sin valor: nunca viajan como null', async () => {
    const created = await (await post(validBody)).json();
    expect('title' in created).toBe(false);
    expect('specificSportId' in created).toBe(false);
    expect('intensityProfileId' in created).toBe(false);
    expect('materialProfileId' in created).toBe(false);
  });

  it('responde 400 validation_failed con la fecha fuera de formato', async () => {
    const response = await post({ ...validBody, date: '01-08-2026' });
    expect(response.status).toBe(400);
    expect((await response.json()).errorCode).toBe('validation_failed');
  });

  it('la sesión creada es visible en el detalle y en el listado', async () => {
    const created = await (await post({ ...validBody, seasonId: 'season-nueva' })).json();

    const detail = await fetch(`${API}/training-sessions/${created.id}`);
    expect(detail.status).toBe(200);

    const list = await (await fetch(`${API}/training-sessions?seasonId=season-nueva`)).json();
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(created.id);
    expect(list[0].blockCount).toBe(0);
    // Sin bloques no hay totales derivados: se omiten, no van a 0 ni a null.
    expect('durationMin' in list[0]).toBe(false);
    expect('distanceM' in list[0]).toBe(false);
  });
});

describe('GET training-sessions', () => {
  it('ordena por fecha y hora ascendentes y filtra por temporada', async () => {
    const list = await (await fetch(`${API}/training-sessions?seasonId=tri-2025`)).json();
    const keys = list.map((s: { date: string; time: string }) => `${s.date}T${s.time}`);
    expect(keys).toEqual([...keys].sort());
    expect(list.every((s: { seasonId: string }) => s.seasonId === 'tri-2025')).toBe(true);
  });

  it('responde 400 validation_failed con un estado fuera del glosario', async () => {
    const response = await fetch(`${API}/training-sessions?status=planned`);
    expect(response.status).toBe(400);
    expect((await response.json()).errorCode).toBe('validation_failed');
  });
});

describe('GET training-sessions/{id}', () => {
  it('responde 404 con el sobre {errorCode, errorMessage}', async () => {
    const response = await fetch(`${API}/training-sessions/no-existe`);
    expect(response.status).toBe(404);
    const body = await response.json();
    expect(body.errorCode).toBe('session_not_found');
    expect(typeof body.errorMessage).toBe('string');
  });
});

describe('PATCH training-sessions/{id} · máquina de estados', () => {
  it('confirma y desconfirma: draft → confirmed → draft', async () => {
    const confirmed = await patch('sess-swim-001', { status: 'scheduled' });
    expect(confirmed.status).toBe(200);
    expect((await confirmed.json()).status).toBe('scheduled');

    const back = await patch('sess-swim-001', { status: 'planned' });
    expect((await back.json()).status).toBe('planned');
  });

  it('devuelve el recurso ENTERO, no un delta', async () => {
    const updated = await (await patch('sess-swim-001', { title: 'Otro título' })).json();
    expect(updated.title).toBe('Otro título');
    expect(updated.id).toBe('sess-swim-001');
    expect(updated.seasonId).toBeTruthy();
    expect(Array.isArray(updated.blocks)).toBe(true);
  });

  it('responde 409 invalid_status_transition al pedir completed', async () => {
    const response = await patch('sess-swim-001', { status: 'finished' });
    expect(response.status).toBe(409);
    expect((await response.json()).errorCode).toBe('invalid_status_transition');
  });

  it('responde 409 session_completed_immutable sobre una sesión completada', async () => {
    const response = await patch('sess-bike-003', {
      title: 'No debería aplicarse',
    });
    expect(response.status).toBe(409);
    expect((await response.json()).errorCode).toBe('session_completed_immutable');
  });

  it('responde 404 session_not_found sobre una sesión inexistente', async () => {
    const response = await patch('no-existe', { title: 'x' });
    expect(response.status).toBe(404);
    expect((await response.json()).errorCode).toBe('session_not_found');
  });
});
