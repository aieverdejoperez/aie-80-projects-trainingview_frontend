// MSW handlers for GET/DELETE /api/siku/memory (SIKU_LEARNING_SPEC.md §4.3 — F4).
// Same rule as stream/feedback handlers: apps/siku-service is a separate origin, so
// these MUST match the SAME absolute URL memory.ts fetches.
//
// Models the real endpoint's semantics with readable example memory (so the flow is
// inspectable in the browser in mock mode): GET returns the sample facts — including
// one preference below the seen>=3 threshold, because transparency shows EVERYTHING
// stored even if it doesn't enter the prompt yet — and DELETE wipes the in-memory
// state, so a GET after DELETE returns an empty memory (RGPD borrado total).

import { env } from '@/lib/env';
import {
  type AthleteMemoryFacts,
  SikuMemoryResponseSchema,
  emptyAthleteMemoryFacts,
} from '@tv/siku-contracts';
import { http, HttpResponse } from 'msw';

// Mismo fallback que use-siku-stream.ts / memory.ts.
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

function sampleFacts(): AthleteMemoryFacts {
  return {
    preferences: [
      {
        fact: 'Prefiere sesiones con material: aletas',
        confidence: 1,
        seen: 5,
        last_seen: '2026-06-28T09:12:00.000Z',
      },
      // Por debajo del umbral seen>=3: se muestra en transparencia pero NO entra al prompt.
      {
        fact: 'prefiere incluir material: palas',
        confidence: 0.4,
        seen: 2,
        last_seen: '2026-06-30T18:40:00.000Z',
      },
    ],
    equipment: [{ fact: 'no usa: PB', seen: 4, last_seen: '2026-06-27T07:30:00.000Z' }],
    load_response: [
      {
        fact: 'suele rebajar la intensidad propuesta',
        seen: 3,
        last_seen: '2026-06-25T20:05:00.000Z',
      },
    ],
    restrictions: [
      {
        fact: 'molestia en hombro derecho',
        declared_by_user: true,
        declared_at: '2026-06-20T10:00:00.000Z',
      },
    ],
  };
}

// Estado mutable del mock: DELETE lo vacía para que el flujo completo (ver → borrar →
// ver vacío) sea recorrible en el navegador sin backend.
let mockState: {
  facts: AthleteMemoryFacts;
  updatedAt: string | null;
  consentAt: string | null;
} = {
  facts: sampleFacts(),
  updatedAt: '2026-06-30T18:40:00.000Z',
  consentAt: '2026-06-01T08:00:00.000Z',
};

/** Solo para tests/dev tooling: restaura la memoria de ejemplo. */
export function __resetSikuMemoryMock(): void {
  mockState = {
    facts: sampleFacts(),
    updatedAt: '2026-06-30T18:40:00.000Z',
    consentAt: '2026-06-01T08:00:00.000Z',
  };
}

export const sikuMemoryHandlers = [
  http.get(`${SIKU_SERVICE_URL}/api/siku/memory`, () =>
    HttpResponse.json(
      // El mock se auto-valida contra el MISMO schema que parsea el cliente: si el
      // contrato cambia y el fixture no, el fallo es inmediato y visible.
      SikuMemoryResponseSchema.parse({
        schema_version: '1',
        enabled: false, // gate DPIA apagado (D5) — igual que el default real.
        consent_at: mockState.consentAt,
        updated_at: mockState.updatedAt,
        facts: mockState.facts,
      }),
      { status: 200 },
    ),
  ),
  http.delete(`${SIKU_SERVICE_URL}/api/siku/memory`, () => {
    mockState = {
      facts: emptyAthleteMemoryFacts(),
      updatedAt: null,
      consentAt: null,
    };
    return HttpResponse.json({ schema_version: '1', deleted: true }, { status: 200 });
  }),
];
