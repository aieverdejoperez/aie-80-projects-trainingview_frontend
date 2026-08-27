export type SessionZoneDto = {
  zone: string;
  label: string;
  minutes: number;
  percentage: number;
  colorToken: string;
};

export type SessionLapDto = {
  lapNumber: number;
  name: string;
  durationFormatted: string;
  distanceKm: number;
  avgSpeedKmh: number;
  avgPowerWatts: number;
  zoneDistribution: number[];
};

export type SessionCommentDto = {
  id: string;
  authorName: string;
  authorRole: 'trainer' | 'athlete';
  timeAgo: string;
  text: string;
  avatarInitials: string;
};

export type SessionWeatherDto = {
  tempC?: number;
  windKmh?: number;
  rpe?: number;
  feeling?: string;
  caloriesKcal?: number;
  equipment?: string;
};

export type SessionElevationDto = {
  gainM: number;
  maxAltM: number;
  minAltM?: number;
};

export type MultiZoneItemDto = {
  zone: string;
  zoneColor: string;
  label: string;
  reps: string;
  dist: string;
  time: string;
  pace: string;
  hr: string;
  rest: string;
  rpe: string;
  pct: string;
};

export type SikuIntervalBlockDto = {
  id: string;
  badgeText?: string;
  badgeColor?: string;
  zonesList?: Array<{ code: string; color: string }>;
  title: string;
  subtitle: string;
  distance: string;
  duration: string;
  pace: string;
  details: string;
  isMultiZone?: boolean;
  expanded?: boolean;
  multiZones?: MultiZoneItemDto[];
  tipo?: string;
  zonaObjetivo?: string;
  recuperacion?: string;
  numSeries?: string;
  repsPorSerie?: string;
  duracionRep?: string;
  distanciaRep?: string;
  ritmoRep?: string;
  potenciaRep?: string;
  frecuenciaCardiacaRep?: string;
  cadenciaRep?: string;
  rpeRep?: string;
};

export type SessionDetailDto = {
  sessionId: string;
  title: string;
  category: string;
  sport: string;
  scheduledAtUtc: string;
  dateFormatted: string;
  durationMinutes: number;
  durationFormatted: string;
  intensityLevel: number;
  intensityLabel: string;
  status: 'planned' | 'scheduled' | 'finished';
  description: string | null;
  athlete?: {
    name: string;
    initials: string;
    avatarUrl?: string;
  };
  zones: SessionZoneDto[];
  metrics: {
    distanceKm?: number;
    avgSpeedKmh?: number;
    avgPowerWatts?: number;
    avgHrBpm?: number;
    caloriesKcal?: number;
    elevationGainM?: number;
    maxSpeedKmh?: number;
    maxHrBpm?: number;
    maxPowerWatts?: number;
    avgCadenceRpm?: number;
    neuromuscular?: number;
    cardiovascular?: number;
    metabolic?: number;
    if?: number;
    npWatts?: number;
    workKj?: number;
  };
  laps?: SessionLapDto[];
  weather?: SessionWeatherDto;
  elevation?: SessionElevationDto;
  comments?: SessionCommentDto[];
  blocks?: SikuIntervalBlockDto[];
  sikuInsight?: string;
};
