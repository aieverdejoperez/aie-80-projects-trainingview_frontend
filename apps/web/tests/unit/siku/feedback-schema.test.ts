// Validación del contrato de feedback F1 (SIKU_LEARNING_SPEC.md §2.2) — el mismo
// schema Zod que valida el endpoint real (apps/siku-service/app/api/siku/feedback) y
// el emisor del cliente (features/siku/api/feedback.ts).

import { FeedbackEventSchema } from '@tv/siku/schemas';
import { describe, expect, it } from 'vitest';

const TURN_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

function baseEvent(overrides: Record<string, unknown> = {}) {
  return {
    turn_id: TURN_ID,
    surface: 'session_generator',
    kind: 'accepted',
    client_ts: new Date().toISOString(),
    ...overrides,
  };
}

describe('FeedbackEventSchema (F1 §2.2)', () => {
  it('acepta los 5 kinds válidos con sus campos condicionales', () => {
    expect(FeedbackEventSchema.safeParse(baseEvent()).success).toBe(true);
    expect(FeedbackEventSchema.safeParse(baseEvent({ kind: 'rejected' })).success).toBe(true);
    expect(FeedbackEventSchema.safeParse(baseEvent({ kind: 'regenerated' })).success).toBe(true);
    expect(FeedbackEventSchema.safeParse(baseEvent({ kind: 'rating', rating: 1 })).success).toBe(
      true,
    );
    expect(FeedbackEventSchema.safeParse(baseEvent({ kind: 'rating', rating: -1 })).success).toBe(
      true,
    );
    expect(
      FeedbackEventSchema.safeParse(
        baseEvent({
          kind: 'accepted_with_edits',
          edit_diff: [
            {
              node_id: 'n1',
              action: 'modified',
              description: 'zone: "Z2" → "Z3"',
            },
          ],
        }),
      ).success,
    ).toBe(true);
  });

  it("rechaza kind='rating' sin el campo rating", () => {
    const result = FeedbackEventSchema.safeParse(baseEvent({ kind: 'rating' }));
    expect(result.success).toBe(false);
  });

  it("rechaza rating fuera de {1,-1} y rating en kinds que no son 'rating'", () => {
    expect(FeedbackEventSchema.safeParse(baseEvent({ kind: 'rating', rating: 0 })).success).toBe(
      false,
    );
    expect(FeedbackEventSchema.safeParse(baseEvent({ kind: 'rating', rating: 5 })).success).toBe(
      false,
    );
    expect(FeedbackEventSchema.safeParse(baseEvent({ kind: 'accepted', rating: 1 })).success).toBe(
      false,
    );
  });

  it("rechaza edit_diff fuera de kind='accepted_with_edits'", () => {
    const result = FeedbackEventSchema.safeParse(
      baseEvent({
        kind: 'accepted',
        edit_diff: [{ node_id: 'n1', action: 'added', description: 'x' }],
      }),
    );
    expect(result.success).toBe(false);
  });

  it('rechaza edit_diff con más de 200 entradas (límite anti-abuso del contrato)', () => {
    const oversized = Array.from({ length: 201 }, (_, i) => ({
      node_id: `n${i}`,
      action: 'added',
      description: 'x',
    }));
    const result = FeedbackEventSchema.safeParse(
      baseEvent({ kind: 'accepted_with_edits', edit_diff: oversized }),
    );
    expect(result.success).toBe(false);
  });

  it('rechaza turn_id no-UUID, client_ts no-ISO, surface y kind desconocidos', () => {
    expect(FeedbackEventSchema.safeParse(baseEvent({ turn_id: 'nope' })).success).toBe(false);
    expect(FeedbackEventSchema.safeParse(baseEvent({ client_ts: 'ayer' })).success).toBe(false);
    expect(FeedbackEventSchema.safeParse(baseEvent({ surface: 'other' })).success).toBe(false);
    expect(FeedbackEventSchema.safeParse(baseEvent({ kind: 'loved_it' })).success).toBe(false);
  });
});
