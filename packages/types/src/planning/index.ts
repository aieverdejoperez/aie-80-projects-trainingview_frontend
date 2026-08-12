import { z } from 'zod';

// ── Session / Activity (base types shared between web + desktop) ─────────────

export const ActivityTypeSchema = z.enum([
  'run',
  'bike',
  'swim',
  'strength',
  'flexibility',
  'rest',
  'other',
]);
export type ActivityType = z.infer<typeof ActivityTypeSchema>;

export const SessionSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  date: z.string().datetime({ offset: true }),
  durationMinutes: z.number().int().positive().nullable().optional(),
  activityType: ActivityTypeSchema,
  description: z.string().nullable().optional(),
  athleteId: z.string().uuid(),
  coachId: z.string().uuid().nullable().optional(),
  completedAt: z.string().datetime({ offset: true }).nullable().optional(),
});
export type Session = z.infer<typeof SessionSchema>;

export const CreateSessionSchema = SessionSchema.omit({ id: true });
export type CreateSession = z.infer<typeof CreateSessionSchema>;
