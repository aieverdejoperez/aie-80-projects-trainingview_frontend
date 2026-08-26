// MSW handlers — SOCIAL TRAINING · RETOS (R024).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy estos endpoints.
// Estos handlers son la spec ejecutable que permite desarrollar la pantalla de
// retos sin backend. Contrato: challenges/api/contracts/challenges.contract.ts.
//   GET  social-training/challenges            → { challenges }
//   POST social-training/challenges/{id}/join  → { challenge } (joined=true, progress=0)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import challengesFx from './fixtures/challenges.json';

const API = getApiBaseUrl();

type ChallengeFixture = (typeof challengesFx.challenges)[number];

export const challengesHandlers = [
  // GET social-training/challenges → { items, totalCount, hasMore }
  http.get(`${API}/social-training/challenges`, ({ request }) => {
    const url = new URL(request.url);
    const limit = Number.parseInt(url.searchParams.get('limit') || '100', 10);
    const offset = Number.parseInt(url.searchParams.get('offset') || '0', 10);

    const items = challengesFx.challenges.slice(offset, offset + limit);
    return HttpResponse.json({
      items,
      totalCount: challengesFx.challenges.length,
      hasMore: offset + limit < challengesFx.challenges.length,
    });
  }),

  // POST social-training/challenges/:challengeId/join → { challenge }
  http.post(`${API}/social-training/challenges/:challengeId/join`, ({ params }) => {
    const id = String(params.challengeId);
    const found = challengesFx.challenges.find((c) => c.id === id) as ChallengeFixture | undefined;
    const base: ChallengeFixture =
      found ??
      ({
        id,
        name: 'Reto',
        metric: 'distance',
        goal: 1,
        unit: 'm',
        participantCount: 0,
        joined: false,
        startAtUtc: '2026-06-01T00:00:00+00:00',
        endAtUtc: '2026-06-30T23:59:59+00:00',
      } as ChallengeFixture);
    return HttpResponse.json({
      challenge: {
        ...base,
        joined: true,
        participantCount: base.joined ? base.participantCount : base.participantCount + 1,
        progress: 0,
      },
    });
  }),
];
