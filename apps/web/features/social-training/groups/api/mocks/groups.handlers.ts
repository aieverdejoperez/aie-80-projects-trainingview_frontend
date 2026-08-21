// MSW handlers — SOCIAL TRAINING · GRUPOS (R023).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy estos endpoints.
// Estos handlers son la spec ejecutable que permite desarrollar la pantalla de
// grupos sin backend. Contrato: groups/api/contracts/groups.contract.ts.
//   GET  social-training/groups            → { groups }
//   POST social-training/groups/{id}/join  → { group } (isMember=true)
//   POST social-training/groups/{id}/leave → { group } (isMember=false)

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import groupsFx from './fixtures/groups.json';

const API = getApiBaseUrl();

type GroupFixture = (typeof groupsFx.items)[number];

/** Devuelve el grupo del fixture con isMember forzado, o un fallback mínimo. */
function membershipResult(groupId: string, isMember: boolean) {
  const found = groupsFx.items.find((g) => g.id === groupId) as GroupFixture | undefined;
  const base: GroupFixture =
    found ??
    ({
      id: groupId,
      name: 'Grupo',
      sport: 'running',
      memberCount: 0,
      isMember,
    } as GroupFixture);
  const delta = isMember ? 1 : -1;
  return {
    group: {
      ...base,
      isMember,
      memberCount: Math.max(0, base.memberCount + (base.isMember === isMember ? 0 : delta)),
    },
  };
}

export const groupsHandlers = [
  // GET social-training/groups → { items, totalCount, hasMore }
  http.get(`${API}/social-training/groups`, ({ request }) => {
    const url = new URL(request.url);
    const limit = Number.parseInt(url.searchParams.get('limit') || '100', 10);
    const offset = Number.parseInt(url.searchParams.get('offset') || '0', 10);

    const items = groupsFx.items.slice(offset, offset + limit);
    return HttpResponse.json({
      items,
      totalCount: groupsFx.items.length,
      hasMore: offset + limit < groupsFx.items.length,
    });
  }),

  // POST social-training/groups/:groupId/join → { group }
  http.post(`${API}/social-training/groups/:groupId/join`, ({ params }) =>
    HttpResponse.json(membershipResult(String(params.groupId), true)),
  ),

  // POST social-training/groups/:groupId/leave → { group }
  http.post(`${API}/social-training/groups/:groupId/leave`, ({ params }) =>
    HttpResponse.json(membershipResult(String(params.groupId), false)),
  ),
];
