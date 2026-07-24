import { describe, expect, it } from 'vitest';
import type { CalendarEventHeader } from '../api/contracts/calendar-view.contract';
import { toChip } from './calendar-container';

const event = {
  eventId: '8f3a1c2e-4b5d-4e6f-9a0b-1c2d3e4f5a6b',
  calendarId: 'c0000000-0000-4000-8000-000000000001',
  sourceModule: 'TrainingSession',
  eventType: 'ActivityScheduled',
  userId: '11111111-1111-1111-1111-111111111111',
  title: 'Actividad Training',
  startAtUtc: '2026-07-06T07:00:00+00:00',
  endAtUtc: '2026-07-06T08:00:00+00:00',
  subtitle: null,
  block: 'deportiva',
  load: 10,
  durationMin: 60,
  position: 0,
  sport: 'running',
} satisfies CalendarEventHeader;

describe('calendar activity identity', () => {
  it('conserves eventId, sourceModule and eventType in the chip', () => {
    expect(toChip(event)).toMatchObject({
      eventId: event.eventId,
      activityId: event.eventId,
      sourceModule: 'TrainingSession',
      eventType: 'ActivityScheduled',
    });
  });
});
