// MSW handlers — SOCIAL TRAINING · EVENTOS (R026).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy estos endpoints.
// Estos handlers son la spec ejecutable que permite desarrollar la pantalla de
// eventos sin backend. Contrato: events/api/contracts/events.contract.ts.
//   GET  social-training/events            → { events }
//   POST social-training/events/{id}/rsvp  → { event } (alterna attending)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import eventsFx from './fixtures/events.json';

const API = getApiBaseUrl();

type EventFixture = (typeof eventsFx.events)[number];

export const eventsHandlers = [
  // GET social-training/events → { events }
  http.get(`${API}/social-training/events`, () => HttpResponse.json(eventsFx)),

  // POST social-training/events/:eventId/rsvp → { event } (toggle attending)
  http.post(`${API}/social-training/events/:eventId/rsvp`, ({ params }) => {
    const id = String(params.eventId);
    const found = eventsFx.events.find((e) => e.id === id) as EventFixture | undefined;
    const base: EventFixture =
      found ??
      ({
        id,
        name: 'Evento',
        sport: 'running',
        startAtUtc: '2026-06-14T07:00:00+00:00',
        attendeeCount: 0,
        attending: false,
        type: 'group_session',
      } as EventFixture);
    const attending = !base.attending;
    return HttpResponse.json({
      event: {
        ...base,
        attending,
        attendeeCount: Math.max(0, base.attendeeCount + (attending ? 1 : -1)),
      },
    });
  }),
];
