import { describe, expect, it } from 'vitest';
import type { ProgrammingEvent } from '../api/contracts/programming-view.contract';
import { buildSportPresentationResolver } from '../lib/sport-presentation';
import { toChip } from '../lib/programming-derive';

/**
 * Catálogo vacío pero YA cargado: toda modalidad resuelve a neutro. Es el resolver
 * correcto para este archivo, que comprueba la IDENTIDAD del chip (eventId, módulo de
 * origen, anclaje horario) y no su color — con un catálogo real de por medio, un cambio
 * de colores rompería tests que no hablan de color.
 */
const resolveNeutral = buildSportPresentationResolver({
  sports: [],
  disciplines: [],
  ready: true,
});

const event = {
  eventId: '8f3a1c2e-4b5d-4e6f-9a0b-1c2d3e4f5a6b',
  userId: '11111111-1111-1111-1111-111111111111',
  seasonId: '2d580000-0000-4000-8000-000000000001',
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
  title: 'Actividad Training',
  status: 'Scheduled',
} satisfies ProgrammingEvent;

describe('programming activity identity', () => {
  it('conserves eventId, sourceModule and eventType in the chip', () => {
    expect(toChip(event, resolveNeutral)).toMatchObject({
      eventId: event.eventId,
      activityId: event.eventId,
      sourceModule: 'TrainingSession',
      eventType: 'ActivityScheduled',
    });
  });

  it('un evento sin programar sigue siendo pintable (se ancla a las 00:00Z de su día)', () => {
    const chip = toChip({ ...event, scheduled: false, startAtUtc: null }, resolveNeutral);
    expect(chip.startAtUtc).toBe('2026-07-06T00:00:00Z');
    expect(chip.status).toBe('draft');
  });
});
