import { z } from 'zod';
const CreateActivityRequestSchema = z
  .object({
    startAtUtc: z.string(),
    sessionId: z.string().uuid().optional(),
    seasonId: z.string().optional(),
    sessionPlan: z
      .object({
        sportDisciplineId: z.string().uuid(),
        name: z.string().min(1).max(80),
        type: z.string().min(1).max(40),
        durationMinutes: z.number().int().min(1),
        intensity: z.enum(['low', 'moderate', 'high', 'maximal']),
        description: z.string().max(500),
        category: z.string().nullable().optional(),
        distanceKm: z.number().min(0).nullable().optional(),
        zones: z
          .array(
            z
              .object({
                zone: z.string(),
                minutes: z.number().int().min(0).nullable(),
                distanceKm: z.number().min(0).nullable(),
              })
              .strict(),
          )
          .optional(),
      })
      .strict(),
  })
  .strict();

try {
  CreateActivityRequestSchema.parse({
        startAtUtc: `2026-07-29T08:00:00Z`,
        seasonId: "some-season-id",
        sessionPlan: {
          sportDisciplineId: "00000000-0000-0000-0000-000000000000",
          name: "Test session",
          type: 'training',
          durationMinutes: 60,
          intensity: 'moderate',
          description: '',
          category: 'sport',
          distanceKm: null,
          zones: [],
        }
  });
  console.log("Success");
} catch (e) {
  console.error(e);
}
