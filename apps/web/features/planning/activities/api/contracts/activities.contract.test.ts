// Tests de contrato — activities (configure / schedule / catalog).
// - catalog: GET activities/catalog → fixture activities-catalog.json (FE-first).
// - configure: POST activities → ActivityView (sin fixture; construimos válido mínimo).
// - schedule: POST activities/{id}/schedule → { eventId, startAtUtc, durationMin } (idem).
// Requests con Zod: ConfigureActivityRequest + ScheduleActivityRequest.

import { describe, expect, it } from 'vitest';

import activitiesCatalogFx from '../mocks/fixtures/activities-catalog.json';
import {
  ActivitiesCatalogResponseSchema,
  ActivityViewSchema,
  ConfigureActivityRequestSchema,
  ScheduleActivityRequestSchema,
  ScheduleActivityResponseSchema,
} from './activities.contract';

const UUID = '9c8b7a6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d';
const UUID2 = '11111111-1111-1111-1111-111111111111';

// ActivityView mínima válida (respuesta 201 de ConfigureActivity).
function makeActivityView() {
  return {
    activityId: UUID,
    userId: UUID2,
    title: 'Sesión de fuerza',
    blockCount: 2,
  };
}

// Respuesta 201 de ScheduleActivity: el hueco asignado, NO la cabecera completa del evento.
function makeScheduleResponse() {
  return {
    eventId: UUID,
    startAtUtc: '2026-06-09T07:00:00+00:00',
    durationMin: 60,
  };
}

describe('contrato activities · catalog (GET activities/catalog)', () => {
  // ─── Test 1 · golden ───────────────────────────────────────────────────────
  it('el fixture activities-catalog parsea contra ActivitiesCatalogResponseSchema', () => {
    expect(() => ActivitiesCatalogResponseSchema.parse(activitiesCatalogFx)).not.toThrow();
  });

  // ─── Test 2 · strict ───────────────────────────────────────────────────────
  it('rechaza una clave inesperada en la respuesta del catálogo (strict muerde)', () => {
    const valid = ActivitiesCatalogResponseSchema.parse(activitiesCatalogFx);
    expect(() => ActivitiesCatalogResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });
});

describe('contrato activities · configure (POST activities)', () => {
  // ─── Test 1 · golden (objeto construido, sin fixture) ──────────────────────
  it('una ActivityView mínima válida parsea', () => {
    expect(() => ActivityViewSchema.parse(makeActivityView())).not.toThrow();
  });

  // ─── Test 2 · strict ───────────────────────────────────────────────────────
  it('rechaza una clave inesperada en ActivityView (strict muerde)', () => {
    expect(() => ActivityViewSchema.parse({ ...makeActivityView(), __extra: 1 })).toThrow();
  });

  // ─── Test 3 · request ──────────────────────────────────────────────────────
  it('ConfigureActivityRequestSchema acepta un body válido (árbol vacío de blocks)', () => {
    expect(() =>
      ConfigureActivityRequestSchema.parse({
        title: 'Mi actividad',
        blocks: [],
      }),
    ).not.toThrow();
  });

  it('ConfigureActivityRequestSchema rechaza un body sin el campo requerido blocks', () => {
    expect(() => ConfigureActivityRequestSchema.parse({ title: 'Mi actividad' })).toThrow();
  });
});

describe('contrato activities · schedule (POST activities/{id}/schedule)', () => {
  // ─── Test 1 · golden (objeto construido, sin fixture) ──────────────────────
  it('la respuesta 201 { eventId, startAtUtc, durationMin } parsea', () => {
    expect(() => ScheduleActivityResponseSchema.parse(makeScheduleResponse())).not.toThrow();
  });

  // ─── Test 2 · strict ───────────────────────────────────────────────────────
  it('rechaza una clave inesperada en la respuesta (strict muerde)', () => {
    expect(() =>
      ScheduleActivityResponseSchema.parse({ ...makeScheduleResponse(), __extra: 1 }),
    ).toThrow();
  });

  it('⭐ rechaza la CalendarEventHeader completa: la respuesta real son 3 campos', () => {
    expect(() =>
      ScheduleActivityResponseSchema.parse({
        ...makeScheduleResponse(),
        sourceModule: 'TrainingSession',
        eventType: 'ActivityScheduled',
        endAtUtc: '2026-06-09T08:00:00+00:00',
      }),
    ).toThrow();
  });

  it('startAtUtc es nullable en la respuesta (igual que en el DTO de calendario)', () => {
    expect(() =>
      ScheduleActivityResponseSchema.parse({ ...makeScheduleResponse(), startAtUtc: null }),
    ).not.toThrow();
  });

  // ─── Test 3 · request ──────────────────────────────────────────────────────
  it('ScheduleActivityRequestSchema acepta un body válido', () => {
    expect(() =>
      ScheduleActivityRequestSchema.parse({
        startAtUtc: '2026-06-09T07:00:00+00:00',
        durationMin: 60,
      }),
    ).not.toThrow();
  });

  it('durationMin es opcional (omitirlo conserva la duración del evento)', () => {
    expect(() =>
      ScheduleActivityRequestSchema.parse({ startAtUtc: '2026-06-09T07:00:00+00:00' }),
    ).not.toThrow();
  });

  it('⭐ RECHAZA durationMinutes: es el nombre viejo que el backend no entiende', () => {
    expect(() =>
      ScheduleActivityRequestSchema.parse({
        startAtUtc: '2026-06-09T07:00:00+00:00',
        durationMinutes: 60,
      }),
    ).toThrow();
  });

  it('ScheduleActivityRequestSchema rechaza durationMin < 1', () => {
    expect(() =>
      ScheduleActivityRequestSchema.parse({
        startAtUtc: '2026-06-09T07:00:00+00:00',
        durationMin: 0,
      }),
    ).toThrow();
  });
});
