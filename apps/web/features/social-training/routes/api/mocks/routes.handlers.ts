// MSW handlers — SOCIAL TRAINING · RUTAS (R025).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy estos endpoints.
// Estos handlers son la spec ejecutable que permite desarrollar la pantalla de
// rutas sin backend. Contrato: routes/api/contracts/routes.contract.ts.
//   GET  social-training/routes             → { routes }
//   POST social-training/routes/{id}/save   → { route } (savedByMe=true)
//   POST social-training/routes/{id}/unsave → { route } (savedByMe=false)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import routesFx from './fixtures/routes.json';

const API = getApiBaseUrl();

type RouteFixture = (typeof routesFx.items)[number];

/** Devuelve la ruta del fixture con savedByMe forzado, o un fallback mínimo. */
function saveResult(routeId: string, savedByMe: boolean) {
  const found = routesFx.items.find((r) => r.id === routeId) as RouteFixture | undefined;
  const base: RouteFixture =
    found ??
    ({
      id: routeId,
      name: 'Ruta',
      sport: 'running',
      distanceM: 0,
      elevationGainM: 0,
      savedByMe,
    } as RouteFixture);
  return { route: { ...base, savedByMe } };
}

export const routesHandlers = [
  // GET social-training/routes → { items, totalCount, hasMore }
  http.get(`${API}/social-training/routes`, ({ request }) => {
    const url = new URL(request.url);
    const limit = Number.parseInt(url.searchParams.get('limit') || '100', 10);
    const offset = Number.parseInt(url.searchParams.get('offset') || '0', 10);

    const items = routesFx.items.slice(offset, offset + limit);
    return HttpResponse.json({
      items,
      totalCount: routesFx.items.length,
      hasMore: offset + limit < routesFx.items.length,
    });
  }),

  // POST social-training/routes/:routeId/save → { route }
  http.post(`${API}/social-training/routes/:routeId/save`, ({ params }) =>
    HttpResponse.json(saveResult(String(params.routeId), true)),
  ),

  // POST social-training/routes/:routeId/unsave → { route }
  http.post(`${API}/social-training/routes/:routeId/unsave`, ({ params }) =>
    HttpResponse.json(saveResult(String(params.routeId), false)),
  ),
];
