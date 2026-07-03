// MSW handlers — BUSINESS / services (listado / alta / patch / borrado).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Estos
// handlers son la spec ejecutable que permite desarrollar el catálogo de servicios
// sin backend. Contrato: features/business/services/api/contracts/business-services.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import businessServicesFx from './fixtures/business-services.json';

const API = getApiBaseUrl();

export const businessServicesHandlers = [
  // GET business/services → { services: BusinessService[] }.
  http.get(`${API}/business/services`, () => HttpResponse.json(businessServicesFx)),

  // POST business/services → BusinessService (eco del body + id generado).
  http.post(`${API}/business/services`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ id: `svc_${Date.now()}`, ...body }, { status: 201 });
  }),

  // PATCH business/services/:id → BusinessService (merge superficial del body).
  http.patch(`${API}/business/services/:id`, async ({ params, request }) => {
    const service = businessServicesFx.services.find((s) => s.id === params.id);
    if (!service) {
      return HttpResponse.json({ message: 'Service not found' }, { status: 404 });
    }
    const patch = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ ...service, ...patch });
  }),

  // DELETE business/services/:id → 204 No Content.
  http.delete(`${API}/business/services/:id`, ({ params }) => {
    const service = businessServicesFx.services.find((s) => s.id === params.id);
    if (!service) {
      return HttpResponse.json({ message: 'Service not found' }, { status: 404 });
    }
    return new HttpResponse(null, { status: 204 });
  }),
];
