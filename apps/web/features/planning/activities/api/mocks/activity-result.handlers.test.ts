// Tests de handlers MSW — resultado de actividad (R12 / TV-863).
// Espejo ejecutable del backend: 201/409/404/400 en POST, 204/404 en DELETE, sobre
// de error {errorCode, errorMessage} y opcionales OMITIDOS (nunca null) en el eco.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ActivityResultViewSchema } from '../contracts/activity-result.contract';

const server = setupServer();

let resetActivityResultsMock: () => void;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const handlersModule = await import('./activities.handlers');
  resetActivityResultsMock = handlersModule.resetActivityResultsMock;
  server.use(...handlersModule.activitiesHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

beforeEach(() => {
  resetActivityResultsMock();
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

const ACTIVITY_ID = '9c8b7a6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d';

const post = (id: string, body?: unknown) =>
  fetch(`http://localhost/api/v1/activities/${id}/result`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });

const del = (id: string) =>
  fetch(`http://localhost/api/v1/activities/${id}/result`, {
    method: 'DELETE',
  });

describe('MSW resultado de actividad · POST /activities/{activityId}/result', () => {
  // ─── CA-R12-001: cuerpo vacío → 201 sin métricas en el eco ─────────────────
  it('201 con cuerpo vacío: status completed, recordedAtUtc presente y métricas OMITIDAS', async () => {
    const response = await post(ACTIVITY_ID);
    expect(response.status).toBe(201);
    const json = await response.json();
    expect(() => ActivityResultViewSchema.parse(json)).not.toThrow();
    expect(json.status).toBe('completed');
    expect(json.activityId).toBe(ACTIVITY_ID);
    expect(typeof json.recordedAtUtc).toBe('string');
    // Omitidos de verdad: las claves no existen (nunca null).
    expect('rpe' in json).toBe(false);
    expect('durationMin' in json).toBe(false);
    expect('distanceM' in json).toBe(false);
    expect('notes' in json).toBe(false);
  });

  it('201 con métricas: eco campo a campo y parse contra el contrato', async () => {
    const response = await post(ACTIVITY_ID, {
      rpe: 7,
      durationMin: 55,
      distanceM: 10000,
      notes: 'Tirada larga',
    });
    expect(response.status).toBe(201);
    const json = await response.json();
    expect(() => ActivityResultViewSchema.parse(json)).not.toThrow();
    expect(json).toMatchObject({
      rpe: 7,
      durationMin: 55,
      distanceM: 10000,
      notes: 'Tirada larga',
    });
  });

  // ─── CA-R12-003: un resultado por actividad ────────────────────────────────
  it('409 result_already_exists en el segundo POST sobre la misma actividad', async () => {
    expect((await post(ACTIVITY_ID)).status).toBe(201);
    const second = await post(ACTIVITY_ID, { rpe: 5 });
    expect(second.status).toBe(409);
    const json = await second.json();
    expect(json.errorCode).toBe('result_already_exists');
    expect(typeof json.errorMessage).toBe('string');
  });

  // ─── CA-R12-005: validación ────────────────────────────────────────────────
  it('400 validation_failed con rpe fuera de rango y no escribe el resultado', async () => {
    const response = await post(ACTIVITY_ID, { rpe: 11 });
    expect(response.status).toBe(400);
    expect((await response.json()).errorCode).toBe('validation_failed');
    // No escribió: un POST válido posterior sigue siendo el primero (201, no 409).
    expect((await post(ACTIVITY_ID)).status).toBe(201);
  });

  // ─── CA-R12-004 (frontera de ruta): id que no es uuid → 404 ────────────────
  it('404 activity_not_found con un activityId que no es uuid', async () => {
    const response = await post('sess_abc123');
    expect(response.status).toBe(404);
    expect((await response.json()).errorCode).toBe('activity_not_found');
  });
});

describe('MSW resultado de actividad · DELETE /activities/{activityId}/result', () => {
  // ─── CA-R12-007: retirar → 204 y la actividad vuelve a planned ─────────────
  it('204 al retirar un resultado existente; después se puede volver a registrar', async () => {
    expect((await post(ACTIVITY_ID)).status).toBe(201);
    const response = await del(ACTIVITY_ID);
    expect(response.status).toBe(204);
    // Reversibilidad deliberada: corregir es retirar y volver a registrar.
    expect((await post(ACTIVITY_ID, { rpe: 6 })).status).toBe(201);
  });

  // ─── CA-R12-008: sin resultado → 404 result_not_found ──────────────────────
  it('404 result_not_found al retirar sin resultado previo', async () => {
    const response = await del(ACTIVITY_ID);
    expect(response.status).toBe(404);
    expect((await response.json()).errorCode).toBe('result_not_found');
  });

  it('404 activity_not_found con un activityId que no es uuid', async () => {
    const response = await del('sess_abc123');
    expect(response.status).toBe(404);
    expect((await response.json()).errorCode).toBe('activity_not_found');
  });
});
