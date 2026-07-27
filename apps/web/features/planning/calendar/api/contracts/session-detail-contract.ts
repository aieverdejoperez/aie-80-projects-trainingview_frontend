import { z } from 'zod';

export const SessionZoneSchema = z.object({
  zone: z.enum(['Z1', 'Z2', 'Z3', 'Z4', 'Z5']),
  label: z.string(),
  minutes: z.number().min(0),
  percentage: z.number().min(0).max(100),
  colorToken: z.string(),
});

export const SessionDetailSchema = z.object({
  sessionId: z.string(),
  title: z.string(),
  category: z.string(),
  sport: z.enum(['running', 'cycling', 'swimming', 'strength', 'trail', 'triathlon', 'yoga', 'climbing']),
  scheduledAtUtc: z.string(),
  dateFormatted: z.string(), // e.g. "Hoy, 18:00"
  durationMinutes: z.number(),
  durationFormatted: z.string(), // e.g. "1h 30m"
  intensityLevel: z.number().min(1).max(5),
  intensityLabel: z.string(), // e.g. "Moderado"
  status: z.enum(['draft', 'scheduled', 'completed']),
  description: z.string().nullable(),
  zones: z.array(SessionZoneSchema),
  metrics: z.object({
    distanceKm: z.number().optional(),
    avgSpeedKmh: z.number().optional(),
    avgPowerWatts: z.number().optional(),
    avgHrBpm: z.number().optional(),
    caloriesKcal: z.number().optional(),
    elevationGainM: z.number().optional(),
  }),
});

export type SessionZoneDto = z.infer<typeof SessionZoneSchema>;
export type SessionDetailDto = z.infer<typeof SessionDetailSchema>;
