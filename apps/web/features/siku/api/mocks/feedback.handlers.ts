import { http, HttpResponse, bypass } from 'msw';

// Mismo fallback que use-siku-stream.ts / feedback.ts.
const SIKU_SERVICE_URL = '';

export const sikuFeedbackHandlers = [
  http.post(`${SIKU_SERVICE_URL}/api/siku/feedback`, async ({ request }) => {
    return fetch(bypass(request)).catch(() => new HttpResponse(null, { status: 202 }));
  }),
];
