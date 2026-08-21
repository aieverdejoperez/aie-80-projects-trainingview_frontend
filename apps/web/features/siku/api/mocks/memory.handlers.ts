import { env } from '@/lib/env';
import { emptyAthleteMemoryFacts } from '@tv/siku-contracts';
import { http, HttpResponse, bypass } from 'msw';

const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

export const sikuMemoryHandlers = [
  http.get(`${SIKU_SERVICE_URL}/api/siku/memory`, ({ request }) => {
    return fetch(bypass(request))
      .then((res) => res)
      .catch(() =>
        HttpResponse.json({
          facts: emptyAthleteMemoryFacts(),
          learned_items: [],
        }),
      );
  }),

  http.delete(`${SIKU_SERVICE_URL}/api/siku/memory`, ({ request }) => {
    return fetch(bypass(request))
      .then((res) => res)
      .catch(() => new HttpResponse(null, { status: 200 }));
  }),
];
