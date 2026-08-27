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
  badgeText: z.string().optional(),
  badgeColor: z.string().optional(),
  zonesList: z
    .array(
      z.object({
        code: z.string(),
        color: z.string(),
      }),
    )
    .optional(),
  title: z.string(),
  subtitle: z.string(),
  distance: z.string(),
  duration: z.string(),
  pace: z.string(),
  details: z.string(),
  isMultiZone: z.boolean().optional(),
  expanded: z.boolean().optional(),
  multiZones: z.array(MultiZoneItemSchema).optional(),
  tipo: z.string().optional(),
  zonaObjetivo: z.string().optional(),
  recuperacion: z.string().optional(),
  numSeries: z.string().optional(),
  repsPorSerie: z.string().optional(),
  duracionRep: z.string().optional(),
  distanciaRep: z.string().optional(),
  ritmoRep: z.string().optional(),
  potenciaRep: z.string().optional(),
  frecuenciaCardiacaRep: z.string().optional(),
  cadenciaRep: z.string().optional(),
  rpeRep: z.string().optional(),
});

export const SessionDetailSchema = z.object({
  sessionId: z.string(),
  title: z.string(),
  category: z.string(),
  sport: z.string(),

  scheduledAtUtc: z.string(),
  dateFormatted: z.string(),
  durationMinutes: z.number(),
  durationFormatted: z.string(),
  intensityLevel: z.number().min(1).max(5),
  intensityLabel: z.string(),
  status: z.enum(['planned', 'scheduled', 'finished']),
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
    neuromuscular: z.number().optional(),
    cardiovascular: z.number().optional(),
    metabolic: z.number().optional(),
    if: z.number().optional(),
    npWatts: z.number().optional(),
    workKj: z.number().optional(),
  }),
  laps: z.array(SessionLapSchema).optional(),
  weather: SessionWeatherSchema.optional(),
  elevation: SessionElevationSchema.optional(),
  comments: z.array(SessionCommentSchema).optional(),
  blocks: z.array(SikuIntervalBlockSchema).optional(),
  sikuInsight: z.string().optional(),
});

export const SaveLibrarySessionSchema = z.object({
  id: z.string(),
  title: z.string(),
  sport: z.string(),
  duration: z.string(),
  neuromuscular: z.string(), cardiovascular: z.string(), metabolic: z.string(),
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

// Telemetry Range Analysis Backend Contract
export const TelemetryRangeAnalysisRequestSchema = z.object({
  sessionId: z.string(),
  startPct: z.number().min(0).max(100),
  endPct: z.number().min(0).max(100),
  startKm: z.number().optional(),
  endKm: z.number().optional(),
});

export const TelemetryRangeAnalysisResponseSchema = z.object({
  sessionId: z.string(),
  label: z.string(),
  durationFormatted: z.string(),
  startKm: z.number(),
  endKm: z.number(),
  avgSpeedKmh: z.number(),
  avgPowerWatts: z.number(),
  avgHrBpm: z.number(),
  maxSpeedKmh: z.number().optional(),
  maxPowerWatts: z.number().optional(),
  maxHrBpm: z.number().optional(),
});

export const UpdateSessionBlocksRequestSchema = z.object({
  sessionId: z.string(),
  blocks: z.array(SikuIntervalBlockSchema),
});

export const UpdateSessionBlocksResponseSchema = z.object({
  sessionId: z.string(),
  success: z.boolean(),
  blocksCount: z.number(),
  updatedAtUtc: z.string(),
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
export type TelemetryRangeAnalysisRequestDto = z.infer<typeof TelemetryRangeAnalysisRequestSchema>;
export type TelemetryRangeAnalysisResponseDto = z.infer<
  typeof TelemetryRangeAnalysisResponseSchema
>;
export type UpdateSessionBlocksRequestDto = z.infer<typeof UpdateSessionBlocksRequestSchema>;
export type UpdateSessionBlocksResponseDto = z.infer<typeof UpdateSessionBlocksResponseSchema>;
