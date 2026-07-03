// MSW handlers — BUSINESS / clients (listado / detalle / patch).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Estos
// handlers son la spec ejecutable que permite desarrollar la gestión de clientes
// sin backend. Contrato: features/business/clients/api/contracts/business-clients.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import businessClientsFx from './fixtures/business-clients.json';

const API = getApiBaseUrl();

export const businessClientsHandlers = [
  // GET business/clients → { clients: BusinessClient[] }.
  http.get(`${API}/business/clients`, () => HttpResponse.json(businessClientsFx)),

  // GET business/clients/:id → BusinessClient (404 si no existe).
  http.get(`${API}/business/clients/:id`, ({ params }) => {
    const client = businessClientsFx.clients.find((c) => c.id === params.id);
    if (!client) {
      return HttpResponse.json({ message: 'Client not found' }, { status: 404 });
    }
    return HttpResponse.json(client);
  }),

  // PATCH business/clients/:id → BusinessClient (merge superficial de status/plan).
  http.patch(`${API}/business/clients/:id`, async ({ params, request }) => {
    const client = businessClientsFx.clients.find((c) => c.id === params.id);
    if (!client) {
      return HttpResponse.json({ message: 'Client not found' }, { status: 404 });
    }
    const patch = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ ...client, ...patch });
  }),
];
