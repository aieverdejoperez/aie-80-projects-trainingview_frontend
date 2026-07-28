import { z } from 'zod';

export const SessionZoneSchema = z.object({
  zone: z.enum(['Z1', 'Z2', 'Z3', 'Z4', 'Z5']),
  label: z.string(),
  minutes: z.number().min(0),
  percentage: z.number().min(0).max(100),
  colorToken: z.string(),
});

export const SessionLapSchema = z.object({
  lapNumber: z.number(),
  name: z.string(),
  durationFormatted: z.string(),
  distanceKm: z.number(),
  avgSpeedKmh: z.number(),
  avgPowerWatts: z.number(),
  zoneDistribution: z.array(z.number()),
});

export const SessionCommentSchema = z.object({
  id: z.string(),
  authorName: z.string(),
  authorRole: z.enum(['trainer', 'athlete']),
  timeAgo: z.string(),
  text: z.string(),
  avatarInitials: z.string(),
});

export const SessionWeatherSchema = z.object({
  tempC: z.number().optional(),
  windKmh: z.number().optional(),
  rpe: z.number().optional(),
  feeling: z.string().optional(),
  caloriesKcal: z.number().optional(),
  equipment: z.string().optional(),
});

export const SessionElevationSchema = z.object({
  gainM: z.number(),
  maxAltM: z.number(),
  minAltM: z.number().optional(),
});

export const MultiZoneItemSchema = z.object({
  zone: z.string(),
  zoneColor: z.string(),
  label: z.string(),
  reps: z.string(),
  dist: z.string(),
  time: z.string(),
  pace: z.string(),
  hr: z.string(),
  rest: z.string(),
  rpe: z.string(),
  pct: z.string(),
});

export const SikuIntervalBlockSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  distance: z.string(),
  duration: z.string(),
  pace: z.string(),
  details: z.string(),
  badgeText: z.string().optional(),
  badgeColor: z.string().optional(),
  zonesList: z.array(z.object({ code: z.string(), color: z.string() })).optional(),
  isMultiZone: z.boolean().optional(),
  expanded: z.boolean().optional(),
  multiZones: z.array(MultiZoneItemSchema).optional(),
});

export const SessionDetailSchema = z.object({
  sessionId: z.string(),
  title: z.string(),
  category: z.string(),
  sport: z.enum([
    'running',
    'cycling',
    'swimming',
    'strength',
    'trail',
    'triathlon',
    'yoga',
    'climbing',
  ]),
  scheduledAtUtc: z.string(),
  dateFormatted: z.string(), // e.g. "Sáb 26 Oct 2024 · 08:44"
  durationMinutes: z.number(),
  durationFormatted: z.string(), // e.g. "2:40:13"
  intensityLevel: z.number().min(1).max(5),
  intensityLabel: z.string(), // e.g. "Moderado"
  status: z.enum(['draft', 'scheduled', 'completed']),
  description: z.string().nullable(),
  athlete: z
    .object({
      name: z.string(),
      initials: z.string(),
      avatarUrl: z.string().optional(),
    })
    .optional(),
  zones: z.array(SessionZoneSchema),
  metrics: z.object({
    distanceKm: z.number().optional(),
    avgSpeedKmh: z.number().optional(),
    avgPowerWatts: z.number().optional(),
    avgHrBpm: z.number().optional(),
    caloriesKcal: z.number().optional(),
    elevationGainM: z.number().optional(),
    maxSpeedKmh: z.number().optional(),
    maxHrBpm: z.number().optional(),
    maxPowerWatts: z.number().optional(),
    avgCadenceRpm: z.number().optional(),
  }),
  weather: SessionWeatherSchema.optional(),
  elevation: SessionElevationSchema.optional(),
  laps: z.array(SessionLapSchema).optional(),
  comments: z.array(SessionCommentSchema).optional(),
  blocks: z.array(SikuIntervalBlockSchema).optional(),
  sikuInsight: z.string().optional(),
});

export const SaveLibrarySessionSchema = z.object({
  id: z.string(),
  title: z.string(),
  sport: z.string(),
  duration: z.string(),
  tss: z.string(),
  distance: z.string(),
  type: z.enum(['session', 'exercise']).default('session'),
  isSiku: z.boolean().optional(),
  badgeText: z.string().optional(),
  blocks: z.array(SikuIntervalBlockSchema).optional(),
  createdAtUtc: z.string().optional(),
});

export const ApplyLibrarySessionSchema = z.object({
  sessionId: z.string(),
  title: z.string(),
  sport: z.string(),
  scheduledDate: z.string().optional(),
  targetDayId: z.string().optional(),
});

export type SessionZoneDto = z.infer<typeof SessionZoneSchema>;
export type SessionLapDto = z.infer<typeof SessionLapSchema>;
export type SessionCommentDto = z.infer<typeof SessionCommentSchema>;
export type SessionWeatherDto = z.infer<typeof SessionWeatherSchema>;
export type SessionElevationDto = z.infer<typeof SessionElevationSchema>;
export type SessionDetailDto = z.infer<typeof SessionDetailSchema>;
export type MultiZoneItemDto = z.infer<typeof MultiZoneItemSchema>;
export type SikuIntervalBlockDto = z.infer<typeof SikuIntervalBlockSchema>;
export type SaveLibrarySessionDto = z.infer<typeof SaveLibrarySessionSchema>;
export type ApplyLibrarySessionDto = z.infer<typeof ApplyLibrarySessionSchema>;
