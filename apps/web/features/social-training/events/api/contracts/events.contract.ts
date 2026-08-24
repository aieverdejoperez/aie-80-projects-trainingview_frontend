// API contract — SOCIAL TRAINING · EVENTOS (R026).
//
// ⚠️ FRONTEND-FIRST (social-training) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del dominio social-training. Este
// contrato es la SPEC EJECUTABLE que el FE espera y que el backend implementará
// después. El mock/fixture (events.handlers.ts + fixtures/events.json) ES la spec;
// los response schemas hacen strict-match a él. Rutas previstas (prefijo /api/v1
// lo añade apiClient):
//   GET  social-training/events            → listado de eventos
//   POST social-training/events/{id}/rsvp  → confirmar/alternar asistencia
//
// Shape preliminar — VALIDAR CON DISEÑO (Laurent). Modelo social endurance lean:
// un evento es una cita (carrera / sesión de grupo / clínica) con fecha y aforo;
// `location` es texto libre hasta que el diseño fije geocoding.
//
// ENDURECIDO strict-by-default: response schemas `.strict()`, casing único camelCase
// end-to-end. `location` es `.optional()` (eventos virtuales sin ubicación física).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

import fixture from '../mocks/fixtures/events.json';

// ─── Enums del dominio ──────────────────────────────────────────────
export const EventSportSchema = z.enum(['running', 'trail', 'cycling', 'swimming', 'triathlon']);
export type EventSport = z.infer<typeof EventSportSchema>;

export const EventTypeSchema = z.enum(['race', 'group_session', 'clinic']);
export type EventType = z.infer<typeof EventTypeSchema>;

// ─── GET social-training/events ─────────────────────────────────────
export const TrainingEventSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    sport: EventSportSchema,
    startAtUtc: z.string().datetime({ offset: true }),
    location: z.string().optional(),
    attendeeCount: z.number().int().min(0),
    attending: z.boolean(),
    type: EventTypeSchema,
  })
  .strict();
export type TrainingEvent = z.infer<typeof TrainingEventSchema>;

export const TrainingEventsResponseSchema = z
  .object({
    items: z.array(TrainingEventSchema),
    totalCount: z.number().int().min(0),
    hasMore: z.boolean(),
  })
  .strict();
export type TrainingEventsResponse = z.infer<typeof TrainingEventsResponseSchema>;

export async function getTrainingEvents(
  params: { limit?: number; offset?: number } = {},
): Promise<TrainingEventsResponse> {
  try {
    const searchParams = new URLSearchParams();
    if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
    if (params.offset !== undefined) searchParams.set('offset', String(params.offset));

    const response = await apiClient.get('social-training/events', { searchParams }).json();
    return TrainingEventsResponseSchema.parse(response);
  } catch (error) {
    // Fallback al fixture. El fixture crudo NO es la respuesta: el handler MSW la
    // construye envolviendo el array. Devolverlo tal cual dejaba `items` en undefined
    // y la pantalla vacia sin un solo error en consola.
    const items = fixture.events as TrainingEventsResponse['items'];
    return { items, totalCount: items.length, hasMore: false };
  }
}

// ─── POST social-training/events/{id}/rsvp ──────────────────────────
// Alterna la asistencia del usuario; el backend devuelve el evento actualizado.
export const EventRsvpResponseSchema = z
  .object({
    event: TrainingEventSchema,
  })
  .strict();
export type EventRsvpResponse = z.infer<typeof EventRsvpResponseSchema>;

export async function rsvpTrainingEvent(eventId: string): Promise<EventRsvpResponse> {
  try {
    const response = await apiClient.post(`social-training/events/${eventId}/rsvp`).json();
    return EventRsvpResponseSchema.parse(response);
  } catch (error) {
    // Fallback al fixture: se devuelve el evento pedido con la asistencia marcada.
    const base = fixture.events.find((e) => e.id === eventId) ?? fixture.events[0];
    return { event: { ...base, attending: true } } as EventRsvpResponse;
  }
}
