// MSW handlers — SOCIAL TRAINING · LA LIGA y los RETOS CON PREMIO (S7, `19150:7769`).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi no expone hoy ninguno de estos cuatro.
// Son la spec ejecutable de `league.contract.ts` y `sponsored.contract.ts`:
//
//   GET  social-training/league                          → { league }
//   POST social-training/league/leave                    → { league: null }
//   GET  social-training/sponsored-challenges            → { items }
//   POST social-training/sponsored-challenges/{id}/join  → { item }
//
// ─────────────────────────────────────────────────────────────────────────────
// LOS DOS POST MUTAN EL FIXTURE, NO DEVUELVEN Y SE OLVIDAN
//
// Es la lección del rsvp de las quedadas: aquel devolvía el cambio y no lo guardaba, así
// que el botón se pulsaba, la petición salía bien, y al volver a la lista todo seguía
// igual — sin un solo error que mirar. Un mock que no persiste no cumple la spec que dice
// ser, y encima enseña una pantalla que miente.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import leagueFx from './fixtures/league.json';
import sponsoredFx from './fixtures/sponsored.json';

const API = getApiBaseUrl();

/** Vivo en memoria: `null` en cuanto alguien sale de la liga. */
let liga: unknown = leagueFx.league;

type Patrocinado = {
  id: string;
  joined: boolean;
  participantCount: number;
  overflowCount: number;
};

export const leagueHandlers = [
  // GET social-training/league → { league }
  http.get(`${API}/social-training/league`, () => HttpResponse.json({ league: liga })),

  // POST social-training/league/leave → { league: null }, Y SE QUEDA FUERA.
  http.post(`${API}/social-training/league/leave`, () => {
    liga = null;
    return HttpResponse.json({ league: null });
  }),

  // GET social-training/sponsored-challenges → { items }
  http.get(`${API}/social-training/sponsored-challenges`, () => HttpResponse.json(sponsoredFx)),

  // POST social-training/sponsored-challenges/:id/join → { item }
  http.post(`${API}/social-training/sponsored-challenges/:id/join`, ({ params }) => {
    const id = String(params.id);
    const items = (sponsoredFx as { items: Patrocinado[] }).items;
    const item = items.find((i) => i.id === id);
    if (!item) {
      return HttpResponse.json(
        { error: 'No hay ningún reto con premio con ese id' },
        { status: 404 },
      );
    }
    if (!item.joined) {
      item.joined = true;
      item.participantCount += 1;
      // Uno más apuntado que no cabe en la pila de caras.
      item.overflowCount += 1;
    }
    return HttpResponse.json({ item });
  }),
];
