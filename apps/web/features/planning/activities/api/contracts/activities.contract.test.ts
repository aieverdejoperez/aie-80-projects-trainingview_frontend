// Tests de contrato — activities (configure / schedule / catalog).
// - catalog: GET activities/catalog → fixture activities-catalog.json (FE-first).
// - configure: POST activities → ActivityView (sin fixture; construimos válido mínimo).
// - schedule: POST activities/{id}/schedule → CalendarEventHeader (idem).
// Requests con Zod: ConfigureActivityRequest + ScheduleActivityRequest.

import { describe, expect, it } from 'vitest';

import activitiesCatalogFx from '../mocks/fixtures/activities-catalog.json';
import {
  ActivitiesCatalogResponseSchema,
  ActivityViewSchema,
  ConfigureActivityRequestSchema,
  ScheduleActivityRequestSchema,
  ScheduledActivityHeaderSchema,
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

// CalendarEventHeader mínima válida (respuesta 201 de ScheduleActivity).
function makeScheduledHeader() {
  return {
    eventId: UUID,
    sourceModule: 'TrainingSession',
    eventType: 'ActivityScheduled',
    userId: UUID2,
    title: 'Actividad programada',
    startAtUtc: '2026-06-09T07:00:00+00:00',
    endAtUtc: '2026-06-09T08:00:00+00:00',
    subtitle: null,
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
  it('una CalendarEventHeader mínima válida parsea', () => {
    expect(() => ScheduledActivityHeaderSchema.parse(makeScheduledHeader())).not.toThrow();
  });

  // ─── Test 2 · strict ───────────────────────────────────────────────────────
  it('rechaza una clave inesperada en ScheduledActivityHeader (strict muerde)', () => {
    expect(() =>
      ScheduledActivityHeaderSchema.parse({
        ...makeScheduledHeader(),
        __extra: 1,
      }),
    ).toThrow();
  });

  // ─── Test 3 · request ──────────────────────────────────────────────────────
  it('ScheduleActivityRequestSchema acepta un body válido', () => {
    expect(() =>
      ScheduleActivityRequestSchema.parse({
        startAtUtc: '2026-06-09T07:00:00+00:00',
        durationMinutes: 60,
      }),
    ).not.toThrow();
  });

  it('ScheduleActivityRequestSchema rechaza durationMinutes < 1', () => {
    expect(() =>
      ScheduleActivityRequestSchema.parse({
        startAtUtc: '2026-06-09T07:00:00+00:00',
        durationMinutes: 0,
      }),
    ).toThrow();
  });
});
