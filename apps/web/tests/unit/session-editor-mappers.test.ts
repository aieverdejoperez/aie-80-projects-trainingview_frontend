// Tests de los mappers editor ↔ contrato training-sessions.
// Lo que se protege aquí es la ida y vuelta del recurso ENTERO: el backend responde
// la sesión completa tanto en el alta como en el PATCH, y el editor la vuelca en su
// store. Un campo que se pierda en el mapeo se traduce en un dato que desaparece de
// la pantalla después de guardar.

import { TrainingSessionSchema } from '@/features/planning/sessions/api/contracts/sessions.contract';
import { describe, expect, it } from 'vitest';

import {
  toCreateSessionRequest,
  toSessionDraft,
  toUpdateSessionRequest,
} from '@/lib/data/session-editor-mappers';
import type { SessionDraft } from '@/lib/data/session-editor-types';

const session = TrainingSessionSchema.parse({
  id: 'sess-1',
  athleteId: 'marti',
  seasonId: 'season-1',
  date: '2026-07-25',
  time: '18:30',
  sportId: 'swimming',
  specificSportId: 'pool-25',
  title: 'Series Z3',
  status: 'confirmed',
  blocks: [
    {
      id: 'b1',
      kind: 'mainset',
      label: '8x100',
      durationMin: 40,
      distanceM: 800,
      intensity: 'Z3',
      expanded: true,
      selected: false,
      nodes: [
        {
          id: 'n1',
          level: 1,
          kind: 'exercise',
          multiplier: '8x',
          volume: '100m',
        },
      ],
    },
  ],
  chat: [],
  dirty: false,
});

describe('toSessionDraft · contrato → editor', () => {
  it('traduce durationMin/distanceM al casing del editor y conserva el árbol V6', () => {
    const draft = toSessionDraft(session);
    expect(draft.id).toBe('sess-1');
    expect(draft.status).toBe('confirmed');
    expect(draft.blocks[0]?.duration_min).toBe(40);
    expect(draft.blocks[0]?.distance_m).toBe(800);
    expect(draft.blocks[0]?.intensity).toBe('Z3');
    expect(draft.blocks[0]?.nodes?.[0]?.volume).toBe('100m');
  });

  it('marca el draft como limpio: lo que hay en pantalla es lo persistido', () => {
    expect(toSessionDraft(session).dirty).toBe(false);
  });
});

describe('toUpdateSessionRequest · editor → PATCH', () => {
  const draft: SessionDraft = toSessionDraft(session);

  it('reconstruye el bloque en camelCase y respeta el estado transicionable', () => {
    const body = toUpdateSessionRequest(draft);
    expect(body.blocks?.[0]?.durationMin).toBe(40);
    expect(body.blocks?.[0]?.distanceM).toBe(800);
    expect(body.status).toBe('confirmed');
  });

  it('omite el estado cuando no es una transición que el editor pueda pedir', () => {
    expect(toUpdateSessionRequest({ ...draft, status: 'completed' }).status).toBeUndefined();
    expect(toUpdateSessionRequest({ ...draft, status: 'assigned' }).status).toBeUndefined();
  });
});

describe('toCreateSessionRequest · editor → POST', () => {
  it('no envía status: toda sesión nace en draft', () => {
    const body = toCreateSessionRequest(toSessionDraft(session));
    expect('status' in body).toBe(false);
    expect(body.seasonId).toBe('season-1');
  });
});
