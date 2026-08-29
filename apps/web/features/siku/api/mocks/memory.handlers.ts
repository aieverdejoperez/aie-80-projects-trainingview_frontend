import { emptyAthleteMemoryFacts } from '@tv/siku-contracts';
import { http, HttpResponse } from 'msw';
import { servicioRealORespaldo } from './servicio-real';

const SIKU_SERVICE_URL = '';

export const sikuMemoryHandlers = [
  http.get(`${SIKU_SERVICE_URL}/api/siku/memory`, ({ request }) => {
    return servicioRealORespaldo(request, () =>
      HttpResponse.json({
        facts: emptyAthleteMemoryFacts(),
        learned_items: [],
      }),
    );
  }),

  http.delete(`${SIKU_SERVICE_URL}/api/siku/memory`, ({ request }) => {
    return servicioRealORespaldo(request, () => new HttpResponse(null, { status: 200 }));
  }),
];
