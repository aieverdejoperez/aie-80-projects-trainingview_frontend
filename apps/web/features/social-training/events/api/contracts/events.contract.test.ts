// Test de CONTRATO — social-training/events (eventos + RSVP).
//
// Verifica golden parse del listado + parse de cada TrainingEvent + `.strict()`,
// y el response de mutación (rsvp alterna la asistencia). LEAN.

// ─────────────────────────────────────────────────────────────────────────────
// POR QUE ESTE FICHERO CAMBIO EL 27-08-2026 (y por que se toco el test, que es lo raro)
//
// La respuesta paginada se migro en el backend a `{items, totalCount, hasMore}`
// —medido: `Modules/Social/Application/Ports/ISocialReader.cs:80-85` (`PaginatedList<T>`)
// y `Queries/GetTrainingChallengesQuery.cs:26-29`— y el esquema Zod se actualizo con el.
// El FIXTURE del mock y ESTE TEST se quedaron en la forma vieja (`{challenges}` /
// `{events}`). Los fixtures hermanos de `groups` y `routes` SI se migraron: se quedaron
// atras dos de cuatro.
//
// Consecuencia que nadie vio: con los mocks puestos, el `.parse()` del contrato rechaza
// la respuesta entera y la pantalla cae al estado de error. Es el mismo agujero que tenia
// `/es/home`, y por el mismo motivo — en beta esos modulos no van por el mock, asi que
// solo muerde en local, justo donde se disenan las pantallas.
//
// El arbitro es el backend, no el test: se corrigieron el fixture y este fichero, no el
// esquema. Los 12 tests estaban en rojo en `beta` ANTES de tocar nada (comprobado
// revirtiendo las rutas exactas y volviendo a correr: mismos 12).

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
    for (const event of parsed.items) {
      expect(() => TrainingEventSchema.parse(event)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = TrainingEventsResponseSchema.parse(fixture);
    expect(() => TrainingEventsResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un evento lanza', () => {
    const event = TrainingEventsResponseSchema.parse(fixture).items[0];
    expect(() => TrainingEventSchema.parse({ ...event, __extra: 1 })).toThrow();
  });

  it('mutación: el response de rsvp parsea con el evento actualizado', () => {
    const event = TrainingEventsResponseSchema.parse(fixture).items[0]!;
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
    const event = TrainingEventsResponseSchema.parse(fixture).items[0];
    expect(() => EventRsvpResponseSchema.parse({ event, __extra: 1 })).toThrow();
  });
});
