// R011 Calendar — types & enums.
// Source of truth para sesiones, vistas, filtros y métricas. Cuando el backend exista, los
// mocks de calendar-mocks.ts se sustituyen por la respuesta del contrato sin tocar UI.

export type ActivityType =
  | 'running'
  | 'trail'
  | 'cycling'
  | 'cycling-road'
  | 'swimming'
  | 'strength'
  | 'physio'
  | 'nutrition'
  | 'psychology'
  | 'recovery'
  | 'brick'
  | 'mobility'
  | 'rest';

export type SessionStatus = 'planned' | 'completed' | 'missed' | 'live';

export type SessionSource = 'manual' | 'siku' | 'coach' | 'plan';

export type IntensityZone = 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5';

export interface SessionMetrics {
  distanceKm?: number;
  durationMin?: number;
  elevationM?: number;
  intensityZone?: IntensityZone;
  tss?: number;
  rpe?: number;
  calories?: number;
  laps?: string;
  paceLabel?: string;
}

export interface CalendarSession {
  id: string;
  date: string;
  startTime?: string;
  type: ActivityType;
  title: string;
  description?: string;
  metrics: SessionMetrics;
  status: SessionStatus;
  source: SessionSource;
  athleteId: string;
  notes?: string;
  location?: string;
}

export interface CalendarWeekSummary {
  weekNumber: number;
  rangeLabel: string;
  start: string;
  end: string;
  totals: {
    durationMin: number;
    distanceKm: number;
    sessions: number;
    tss: number;
  };
  sikuFeedback?: string;
  distribution: ReadonlyArray<{
    day: 'L' | 'M' | 'X' | 'J' | 'V' | 'S' | 'D';
    tss: number;
  }>;
}

export type CalendarView = 'day' | 'week' | 'month' | 'year' | 'list';
export type DisplayMode = 'stacked' | 'lanes';
export type WeeksVisible = 1 | 2 | 3 | 4 | 6;
export type MetricsRange = 'week' | 'month' | 'season' | 'custom';

export interface CalendarFilters {
  sports: ActivityType[];
  statuses: SessionStatus[];
  sources: SessionSource[];
}

export interface AthleteOption {
  id: string;
  name: string;
  role: string;
  avatarColor: string;
}

export interface SeasonOption {
  id: string;
  name: string;
  sport: string;
  startDate: string;
  endDate: string;
  goal?: { name: string; date: string };
}

export interface SeasonGoalProgress {
  type: ActivityType;
  label: string;
  done: number;
  goal: number;
  unit: string;
}

export interface MetricsTrendPoint {
  weekNumber: number;
  weekLabel: string;
  tss: number;
  distanceKm: number;
  hours: number;
}

export interface ZoneDistribution {
  zone: IntensityZone;
  label: string;
  durationMin: number;
  pct: number;
}

export interface SportLoadByDay {
  day: 'L' | 'M' | 'X' | 'J' | 'V' | 'S' | 'D';
  tss: number;
  bySport: Partial<Record<ActivityType, number>>;
}

export interface CaloriesByDay {
  day: 'L' | 'M' | 'X' | 'J' | 'V' | 'S' | 'D';
  kcal: number;
}
