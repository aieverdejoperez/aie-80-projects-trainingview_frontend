// MSW handlers — SOCIAL TRAINING · EVENTOS (R026).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy estos endpoints.
// Estos handlers son la spec ejecutable que permite desarrollar la pantalla de
// eventos sin backend. Contrato: events/api/contracts/events.contract.ts.
//   GET  social-training/events            → { items, totalCount, hasMore }
//   POST social-training/events/{id}/rsvp  → { event } (alterna attending)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import eventsFx from './fixtures/events.json';

const API = getApiBaseUrl();

type EventFixture = (typeof eventsFx.items)[number];

export const eventsHandlers = [
  // GET social-training/events → { items, totalCount, hasMore }
  http.get(`${API}/social-training/events`, ({ request }) => {
    const url = new URL(request.url);
    const limit = Number.parseInt(url.searchParams.get('limit') || '100', 10);
    const offset = Number.parseInt(url.searchParams.get('offset') || '0', 10);

    const items = eventsFx.items.slice(offset, offset + limit);
    return HttpResponse.json({
      items,
      totalCount: eventsFx.items.length,
      hasMore: offset + limit < eventsFx.items.length,
    });
  }),

  // POST social-training/events/:eventId/rsvp → { event } (toggle attending)
  http.post(`${API}/social-training/events/:eventId/rsvp`, ({ params }) => {
    const id = String(params.eventId);
    const found = eventsFx.items.find((e) => e.id === id) as EventFixture | undefined;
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
    const actualizado = {
      ...base,
      attending,
      attendeeCount: Math.max(0, base.attendeeCount + (attending ? 1 : -1)),
    };

    // SE GUARDA EN EL FIXTURE, no solo se devuelve.
    //
    // Antes esto devolvia el evento cambiado y no tocaba la lista, asi que el siguiente
    // `GET social-training/events` volvia a decir que NO vas. Medido en pantalla: pulsar
    // «Me apunto» dejaba el boton igual, el recuento igual y ningun error — la clase de
    // fallo que hace pensar que el boton esta roto cuando la peticion sale bien.
    //
    // El mock es la spec ejecutable del muro: un gesto que no persiste no la cumple.
    if (found) {
      const i = eventsFx.items.indexOf(found);
      if (i >= 0) (eventsFx.items as EventFixture[])[i] = actualizado;
    }

    return HttpResponse.json({ event: actualizado });
  }),
];
