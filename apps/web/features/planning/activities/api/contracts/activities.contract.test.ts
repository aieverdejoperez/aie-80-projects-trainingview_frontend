// Tests de contrato — activities (create / schedule / catalog).
// - catalog: GET activities/catalog → fixture activities-catalog.json (FE-first).
// - create: POST activities → 201 con la MISMA CalendarEventHeader que /calendar
//   (R12 alta-actividad; ConfigureActivity/ActivityView RETIRADOS con el endpoint).
// - schedule: POST activities/{id}/schedule → { eventId, startAtUtc, durationMin }.
// Requests con Zod: CreateActivityRequest + ScheduleActivityRequest.

import { describe, expect, it } from 'vitest';

import { ProgrammingEventSchema } from '../../../programming/api/contracts/programming-view.contract';
import activitiesCatalogFx from '../mocks/fixtures/activities-catalog.json';
import {
  ActivitiesCatalogResponseSchema,
  CreateActivityRequestSchema,
  ScheduleActivityRequestSchema,
  ScheduleActivityResponseSchema,
} from './activities.contract';

const UUID = '9c8b7a6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d';
const UUID2 = '11111111-1111-1111-1111-111111111111';
const DISCIPLINE_ID = '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03';

// Cuerpo mínimo válido del alta (POST /activities).
function makeCreateRequest() {
  return {
    startAtUtc: '2026-07-27T09:00:00Z',
    sessionPlan: {
      sportDisciplineId: DISCIPLINE_ID,
      name: 'Serie 6×400 a CV',
      type: 'training',
      durationMinutes: 60,
      intensity: 'moderate',
      description: '',
    },
  };
}

// Respuesta 201 del alta: CalendarEventHeader COMPLETA (la misma que /calendar).
function makeCreatedEventHeader() {
  return {
    eventId: UUID,
    userId: UUID2,
    seasonId: null,
    sportDisciplineId: DISCIPLINE_ID,
    sessionPlanId: null,
    sessionId: UUID2,
    sessionResultId: null,
    sourceModule: 'TrainingSession',
    eventType: 'ActivityScheduled',
    scheduled: true,
    startAtUtc: '2026-07-27T09:00:00Z',
    endAtUtc: '2026-07-27T10:00:00Z',
    date: '2026-07-27',
    durationMin: 60,
    title: 'Serie 6×400 a CV',
    status: 'planned',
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

describe('contrato activities · create (POST activities, R12 alta-actividad)', () => {
  // ─── Test 1 · golden (respuesta 201 = CalendarEventHeader) ─────────────────
  it('el 201 del alta parsea contra ProgrammingEventSchema (mismo DTO que /calendar)', () => {
    expect(() => ProgrammingEventSchema.parse(makeCreatedEventHeader())).not.toThrow();
  });

  // ─── Test 2 · strict ───────────────────────────────────────────────────────
  it('rechaza una clave inesperada en la cabecera (strict muerde)', () => {
    expect(() =>
      ProgrammingEventSchema.parse({ ...makeCreatedEventHeader(), __extra: 1 }),
    ).toThrow();
  });

  it('⭐ rechaza la ActivityView vieja (activityId+blockCount): ese DTO murió con ConfigureActivity', () => {
    expect(() =>
      ProgrammingEventSchema.parse({
        activityId: UUID,
        userId: UUID2,
        title: 'Sesión de fuerza',
        blockCount: 2,
      }),
    ).toThrow();
  });

  // ─── Test 3 · request ──────────────────────────────────────────────────────
  it('acepta el body mínimo (sin sessionId ni seasonId: ambos opcionales)', () => {
    expect(() => CreateActivityRequestSchema.parse(makeCreateRequest())).not.toThrow();
  });

  it('acepta sessionId y seasonId opcionales', () => {
    expect(() =>
      CreateActivityRequestSchema.parse({
        ...makeCreateRequest(),
        sessionId: UUID,
        seasonId: UUID2,
      }),
    ).not.toThrow();
  });

  it('rechaza un sportDisciplineId que no es uuid (nada de literales locales)', () => {
    expect(() =>
      CreateActivityRequestSchema.parse({
        ...makeCreateRequest(),
        sessionPlan: {
          ...makeCreateRequest().sessionPlan,
          sportDisciplineId: 'running',
        },
      }),
    ).toThrow();
  });

  it('rechaza durationMinutes < 1', () => {
    expect(() =>
      CreateActivityRequestSchema.parse({
        ...makeCreateRequest(),
        sessionPlan: { ...makeCreateRequest().sessionPlan, durationMinutes: 0 },
      }),
    ).toThrow();
  });

  it('⭐ RECHAZA durationMin: ese nombre es del body de /schedule, no del alta', () => {
    const { durationMinutes: _omit, ...plan } = makeCreateRequest().sessionPlan;
    expect(() =>
      CreateActivityRequestSchema.parse({
        ...makeCreateRequest(),
        sessionPlan: { ...plan, durationMin: 60 },
      }),
    ).toThrow();
  });

  it('rechaza un sessionId que no es uuid', () => {
    expect(() =>
      CreateActivityRequestSchema.parse({
        ...makeCreateRequest(),
        sessionId: 'act_123',
      }),
    ).toThrow();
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
      ScheduleActivityResponseSchema.parse({
        ...makeScheduleResponse(),
        __extra: 1,
      }),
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
      ScheduleActivityResponseSchema.parse({
        ...makeScheduleResponse(),
        startAtUtc: null,
      }),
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
      ScheduleActivityRequestSchema.parse({
        startAtUtc: '2026-06-09T07:00:00+00:00',
      }),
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
