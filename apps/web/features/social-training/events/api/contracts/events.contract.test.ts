// Test de CONTRATO — social-training/events (eventos + RSVP).
//
// Verifica golden parse del listado + parse de cada TrainingEvent + `.strict()`,
// y el response de mutación (rsvp alterna la asistencia). LEAN.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/events.json';
import {
  EventRsvpResponseSchema,
  TrainingEventSchema,
  TrainingEventsResponseSchema,
} from './events.contract';

describe('contrato social-training/events', () => {
  it('golden: el fixture parsea TrainingEventsResponseSchema sin lanzar', () => {
    expect(() => TrainingEventsResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada evento del fixture parsea TrainingEventSchema', () => {
    const parsed = TrainingEventsResponseSchema.parse(fixture);
    for (const event of parsed.events) {
      expect(() => TrainingEventSchema.parse(event)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = TrainingEventsResponseSchema.parse(fixture);
    expect(() => TrainingEventsResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un evento lanza', () => {
    const event = TrainingEventsResponseSchema.parse(fixture).events[0];
    expect(() => TrainingEventSchema.parse({ ...event, __extra: 1 })).toThrow();
  });

  it('mutación: el response de rsvp parsea con el evento actualizado', () => {
    const event = TrainingEventsResponseSchema.parse(fixture).events[0]!;
    expect(() =>
      EventRsvpResponseSchema.parse({
        event: {
          ...event,
          attending: !event.attending,
          attendeeCount: event.attendeeCount + 1,
        },
      }),
    ).not.toThrow();
  });

  it('strict: una clave extra en el response de rsvp lanza', () => {
    const event = TrainingEventsResponseSchema.parse(fixture).events[0];
    expect(() => EventRsvpResponseSchema.parse({ event, __extra: 1 })).toThrow();
  });
});
