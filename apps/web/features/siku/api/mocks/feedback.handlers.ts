// MSW handler for POST /api/siku/feedback (SIKU_LEARNING_SPEC.md §2.3 — F1). Same
// rule as stream.handlers.ts: apps/siku-service is a separate origin, so the handler
// MUST match the SAME absolute URL feedback.ts fetches (memory: MSW handlers mirror
// the exact URL the caller uses, never assume same-origin).
//
// Mirrors the real endpoint's semantics: validates the event shape with the SAME Zod
// schema and answers 202 (fire-and-forget contract) or 400. Persistence is server-side
// only — nothing to mock beyond the acknowledgment.

import { env } from '@/lib/env';
import { FeedbackEventSchema } from '@tv/siku-contracts';
import { http, HttpResponse } from 'msw';

// Mismo fallback que use-siku-stream.ts / feedback.ts.
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

export const sikuFeedbackHandlers = [
  http.post(`${SIKU_SERVICE_URL}/api/siku/feedback`, async ({ request }) => {
    const body = FeedbackEventSchema.safeParse(await request.json());
    if (!body.success) {
      return HttpResponse.json(
        { error: 'Invalid feedback event', issues: body.error.issues },
        { status: 400 },
      );
    }
    return HttpResponse.json({ accepted: true }, { status: 202 });
  }),
];
