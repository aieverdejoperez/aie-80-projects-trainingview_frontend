// Contrato del evento de feedback de usuario sobre un turno de SIKU
// (SIKU_LEARNING_SPEC.md §2.2 — F1). Lo emite el cliente (tool-bridge / chat panel /
// use-siku-stream) fire-and-forget contra POST /api/siku/feedback del siku-service,
// que lo valida con ESTE schema antes de persistirlo en `feedback_events`.

import { z } from 'zod';
import { IRDiffSchema } from './session.schema';
import { SikuSurfaceSchema } from './siku-context.schema';

export const FeedbackKindSchema = z.enum([
  'accepted',
  'accepted_with_edits',
  'rejected',
  'regenerated',
  'rating',
]);
export type FeedbackKind = z.infer<typeof FeedbackKindSchema>;

export const FeedbackEventSchema = z
  .object({
    /** turnId emitido por el server en el evento SSE `metadata` (agentic-loop.ts). */
    turn_id: z.string().uuid(),
    surface: SikuSurfaceSchema,
    kind: FeedbackKindSchema,
    /** Solo para kind='accepted_with_edits': qué tocó el usuario tras aplicar. */
    edit_diff: z.array(IRDiffSchema).max(200).optional(),
    /** Solo para kind='rating': pulgar arriba (1) / abajo (-1). */
    rating: z.union([z.literal(1), z.literal(-1)]).optional(),
    client_ts: z.string().datetime(),
  })
  .superRefine((event, ctx) => {
    if (event.kind === 'rating' && event.rating === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rating'],
        message: "kind='rating' requiere el campo rating (1 | -1)",
      });
    }
    if (event.kind !== 'rating' && event.rating !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rating'],
        message: "rating solo es válido con kind='rating'",
      });
    }
    if (event.kind !== 'accepted_with_edits' && event.edit_diff !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['edit_diff'],
        message: "edit_diff solo es válido con kind='accepted_with_edits'",
      });
    }
  });
export type FeedbackEvent = z.infer<typeof FeedbackEventSchema>;
