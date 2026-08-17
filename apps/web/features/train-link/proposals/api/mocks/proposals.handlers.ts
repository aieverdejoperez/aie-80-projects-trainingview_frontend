// MSW handlers — TRAIN-LINK · PROPOSALS (R037, propuestas coach↔atleta).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy train-link/*.
// Estos handlers + el contrato Zod (.strict()) SON la spec ejecutable.
// Contrato: features/train-link/proposals/api/contracts/proposals.contract.ts.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import proposalsFx from './fixtures/proposals.json';

const API = getApiBaseUrl();

export const proposalsHandlers = [
  // GET train-link/proposals → { proposals[] }
  http.get(`${API}/train-link/proposals`, () => HttpResponse.json(proposalsFx)),

  // POST train-link/proposals → Proposal (nace en estado `sent`).
  http.post(`${API}/train-link/proposals`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: `prop-${Date.now()}`,
        status: 'sent',
        createdAtUtc: new Date().toISOString(),
        ...body,
      },
      { status: 201 },
    );
  }),

  // PATCH train-link/proposals/:id → Proposal (accept/reject; 404 si no existe).
  http.patch(`${API}/train-link/proposals/:id`, async ({ params, request }) => {
    const proposal = proposalsFx.proposals.find((p) => p.id === params.id);
    if (!proposal) {
      return HttpResponse.json({ message: 'Proposal not found' }, { status: 404 });
    }
    const patch = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json({ ...proposal, ...patch });
  }),
];
