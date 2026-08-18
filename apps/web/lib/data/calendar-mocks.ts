// R011 Calendar — mocks deterministas anclados al lunes de la semana actual.
// Replica el patrón de los frames Figma R011: triatleta entrenando 70.3, 3 semanas con
// distribución multi-deporte (run/bike/swim/strength + physio/nutrition/psychology/recovery).
// Si el usuario navega a semanas anteriores/posteriores se generan a partir de un patrón cíclico.

import type {
  AthleteOption,
  CalendarSession,
  CalendarWeekSummary,
  CaloriesByDay,
  MetricsTrendPoint,
  SeasonGoalProgress,
  SeasonOption,
  SportLoadByDay,
  ZoneDistribution,
} from './calendar-types';
import {
  addDays,
  isoDate,
  isoWeekNumber,
  monthName,
  parseISODate,
  startOfWeek,
} from './calendar-utils';

const DEFAULT_ATHLETE = 'ath-marti';

// === SEED PATTERN (3 semanas, replica Figma) ===
// Cada array = los 7 días de la semana (LUN..DOM) con sus sesiones.
type DaySeed = ReadonlyArray<Omit<CalendarSession, 'id' | 'date' | 'athleteId'>>;

const WEEK_PATTERN: ReadonlyArray<ReadonlyArray<DaySeed>> = [
  // Semana A — volumen alto bike (replica S21)
  [
    [
      sess(
        'running',
        'Rodaje Z2',
        {
          distanceKm: 8.4,
          durationMin: 54,
          elevationM: 304,
          intensityZone: 'Z2',
          tss: 60,
        },
        'planned',
        'siku',
      ),
      sess(
        'strength',
        'Gym A1',
        { durationMin: 60, laps: '12 ejercicios', tss: 35 },
        'planned',
        'plan',
      ),
      sess('physio', 'Fisioterapia', { durationMin: 30 }, 'planned', 'manual', 'Clínica Mallorca'),
      sess('nutrition', 'Plan nutricional', {}, 'planned', 'siku', undefined, 'Carbs 6g/kg'),
    ],
    [
      sess(
        'swimming',
        'Técnica aeróbica',
        {
          distanceKm: 3.0,
          durationMin: 74,
          intensityZone: 'Z2',
          tss: 70,
          laps: '12×250',
        },
        'planned',
        'coach',
      ),
      sess('nutrition', 'Plan B2', {}, 'planned', 'siku', undefined, '5g/kg'),
    ],
    [
      sess(
        'cycling',
        'Intervalos VO2',
        {
          distanceKm: 29.4,
          durationMin: 79,
          elevationM: 410,
          intensityZone: 'Z5',
          tss: 110,
        },
        'planned',
        'coach',
      ),
      sess(
        'strength',
        'Core 20min',
        { durationMin: 20, laps: '6 ejercicios', tss: 18 },
        'planned',
        'plan',
      ),
      sess('psychology', 'Sesión mental', { durationMin: 30 }, 'planned', 'manual'),
    ],
    [
      sess(
        'swimming',
        'Umbral 30’',
        { distanceKm: 3.0, durationMin: 74, intensityZone: 'Z3', tss: 85 },
        'planned',
        'coach',
        undefined,
        'CSS test',
      ),
      sess(
        'trail',
        'Trail · Cuestas D+',
        {
          distanceKm: 8.4,
          durationMin: 54,
          intensityZone: 'Z4',
          tss: 75,
          elevationM: 320,
          laps: '10×30"',
        },
        'planned',
        'siku',
      ),
      sess('nutrition', 'Recuperación', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'running',
        'Tempo 40’',
        { distanceKm: 8.4, durationMin: 54, intensityZone: 'Z3', tss: 78 },
        'planned',
        'siku',
      ),
      sess(
        'strength',
        'Gym A2',
        { durationMin: 60, laps: '12 ejercicios', tss: 35 },
        'planned',
        'plan',
      ),
      sess('nutrition', 'Pre-largo', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'cycling-road',
        'Ruta · Largo Z2',
        {
          distanceKm: 129.4,
          durationMin: 319,
          elevationM: 1820,
          intensityZone: 'Z2',
          tss: 240,
        },
        'planned',
        'coach',
      ),
      sess('recovery', 'Sauna 20 min', { durationMin: 20 }, 'planned', 'manual'),
      sess('nutrition', 'Durante · 80g/h', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'trail',
        'Trail · Senda del bosque',
        {
          distanceKm: 12.9,
          durationMin: 79,
          intensityZone: 'Z2',
          tss: 90,
          elevationM: 480,
        },
        'planned',
        'siku',
      ),
      sess('physio', 'Masaje 60 min', { durationMin: 60 }, 'planned', 'manual'),
      sess('nutrition', 'Rest day +400kcal', {}, 'planned', 'siku'),
    ],
  ],
  // Semana B — pico carga (replica S22)
  [
    [
      sess(
        'running',
        'Regenerativo Z1',
        { distanceKm: 6.0, durationMin: 36, intensityZone: 'Z1', tss: 30 },
        'planned',
        'plan',
      ),
      sess('physio', 'Fisioterapia', { durationMin: 40 }, 'planned', 'manual'),
      sess('nutrition', 'Déficit ligero', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'swimming',
        'Técnica + Umbral',
        { distanceKm: 3.2, durationMin: 74, intensityZone: 'Z3', tss: 78 },
        'planned',
        'coach',
      ),
      sess(
        'strength',
        'Gym B1',
        { durationMin: 50, laps: '10 ejercicios', tss: 32 },
        'planned',
        'plan',
      ),
      sess('nutrition', '5g/kg', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'cycling',
        'Intervalos SST',
        {
          distanceKm: 32.5,
          durationMin: 85,
          elevationM: 250,
          intensityZone: 'Z4',
          tss: 115,
        },
        'planned',
        'coach',
      ),
      sess('recovery', 'Masaje 45 min', { durationMin: 45 }, 'planned', 'manual'),
    ],
    [
      sess(
        'swimming',
        'Umbral 4×400',
        { distanceKm: 2.8, durationMin: 65, intensityZone: 'Z4', tss: 80 },
        'planned',
        'coach',
      ),
      sess(
        'running',
        'Series 8×400',
        { distanceKm: 7.2, durationMin: 50, intensityZone: 'Z5', tss: 95 },
        'planned',
        'coach',
      ),
      sess('psychology', 'Visualización', { durationMin: 20 }, 'planned', 'manual'),
      sess('nutrition', 'Recuperación', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'running',
        'Rodaje largo',
        { distanceKm: 16.0, durationMin: 105, intensityZone: 'Z2', tss: 130 },
        'planned',
        'siku',
      ),
      sess(
        'strength',
        'Core 30min',
        { durationMin: 30, laps: '8 ejercicios', tss: 20 },
        'planned',
        'plan',
      ),
      sess('nutrition', 'Pre-largo', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'cycling-road',
        'Ruta · Largo + sprints',
        {
          distanceKm: 140.0,
          durationMin: 340,
          elevationM: 1400,
          intensityZone: 'Z2',
          tss: 280,
        },
        'planned',
        'coach',
      ),
      sess('recovery', 'Baño frío', { durationMin: 10 }, 'planned', 'manual'),
      sess('nutrition', '80g/h', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'brick',
        'Brick run–bike',
        { distanceKm: 110.0, durationMin: 220, intensityZone: 'Z3', tss: 200 },
        'planned',
        'coach',
        undefined,
        '90 + 20 km',
      ),
      sess('physio', 'Fisioterapia', { durationMin: 60 }, 'planned', 'manual', 'Domicilio'),
      sess('nutrition', 'Rest', {}, 'planned', 'siku'),
    ],
  ],
  // Semana C — ajuste pre-carrera (replica S23)
  [
    [
      sess(
        'running',
        'Regenerativo',
        { distanceKm: 5.0, durationMin: 32, intensityZone: 'Z1', tss: 25 },
        'planned',
        'plan',
      ),
      sess('physio', 'Fisioterapia', { durationMin: 45 }, 'planned', 'manual'),
      sess('nutrition', 'Hidratación +2L', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'swimming',
        'Aeróbico T1',
        { distanceKm: 2.8, durationMin: 65, intensityZone: 'Z2', tss: 60 },
        'planned',
        'plan',
      ),
      sess(
        'strength',
        'Activación 30’',
        { durationMin: 30, laps: '6 ejercicios', tss: 18 },
        'planned',
        'plan',
      ),
      sess('nutrition', '5g/kg', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'cycling',
        'Z3 tempo',
        { distanceKm: 45.0, durationMin: 95, intensityZone: 'Z3', tss: 100 },
        'planned',
        'coach',
      ),
      sess('psychology', 'Sesión grupal', { durationMin: 60 }, 'planned', 'manual'),
    ],
    [
      sess(
        'swimming',
        'Test 1.500m',
        { distanceKm: 2.4, durationMin: 55, intensityZone: 'Z4', tss: 75 },
        'planned',
        'coach',
      ),
      sess(
        'running',
        'Rodaje suave',
        { distanceKm: 8.0, durationMin: 50, intensityZone: 'Z2', tss: 55 },
        'planned',
        'plan',
      ),
      sess('nutrition', 'Recup.', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'strength',
        'Gym tapering',
        { durationMin: 40, laps: '8 ejercicios', tss: 22 },
        'planned',
        'plan',
      ),
      sess('recovery', 'Estiramientos', { durationMin: 25 }, 'planned', 'manual'),
    ],
    [
      sess(
        'brick',
        'Simulacro 70.3',
        { distanceKm: 112.9, durationMin: 350, intensityZone: 'Z3', tss: 320 },
        'planned',
        'coach',
        undefined,
        '1.9 / 90 / 21 km',
      ),
      sess('nutrition', 'Estrategia carrera', {}, 'planned', 'siku'),
    ],
    [
      sess(
        'running',
        'Activación',
        { distanceKm: 4.0, durationMin: 26, intensityZone: 'Z1', tss: 18 },
        'planned',
        'plan',
      ),
      sess('physio', 'Masaje pre-carrera', { durationMin: 50 }, 'planned', 'manual'),
      sess('recovery', 'Sauna', { durationMin: 20 }, 'planned', 'manual'),
    ],
  ],
];

function sess(
  type: CalendarSession['type'],
  title: string,
  metrics: CalendarSession['metrics'],
  status: CalendarSession['status'],
  source: CalendarSession['source'],
  location?: string,
  description?: string,
): Omit<CalendarSession, 'id' | 'date' | 'athleteId'> {
  return { type, title, metrics, status, source, location, description };
}

const SIKU_FEEDBACKS = [
  'Semana con volumen alto en bike. Mantén la hidratación los días de calor y asegura 8h de sueño antes del largo del sábado.',
  'Semana más exigente. El brick del domingo es clave: ajusta ritmo de carrera tras ciclismo. RPE objetivo ≤ 7.',
  'Semana de ajuste pre-carrera. El simulacro del sábado replica la distancia objetivo — mantén ritmos conservadores y mide transiciones.',
  'Carga moderada. Buen momento para reforzar técnica de natación y recuperar piernas tras la semana de pico.',
];

// === API PÚBLICA DE LOS MOCKS ===

export function getAthletes(): AthleteOption[] {
  return [
    {
      id: DEFAULT_ATHLETE,
      name: 'Marti Verdejo Amengual',
      role: 'Atleta',
      avatarColor: 'oklch(56% 0.12 185)',
    },
    {
      id: 'ath-laia',
      name: 'Laia Ferré',
      role: 'Atleta',
      avatarColor: 'oklch(60% 0.18 24)',
    },
    {
      id: 'ath-pol',
      name: 'Pol Mestre',
      role: 'Atleta',
      avatarColor: 'oklch(60% 0.16 144)',
    },
  ];
}

export function getSeasons(): SeasonOption[] {
  const y = new Date().getFullYear();
  return [
    {
      id: 'season-2026-tri',
      name: `Temporada ${y} — Triatlón`,
      sport: 'triathlon',
      startDate: `${y}-01-01`,
      endDate: `${y}-12-31`,
      goal: { name: 'Triatlón 70.3 Mallorca', date: `${y}-08-10` },
    },
    {
      id: 'season-2026-run',
      name: `Temporada ${y} — Running`,
      sport: 'running',
      startDate: `${y}-01-01`,
      endDate: `${y}-12-31`,
    },
  ];
}

/** Devuelve N semanas consecutivas a partir del lunes ancla (anchor week). */
export function getSessionsForRange(
  start: Date,
  end: Date,
  athleteId = DEFAULT_ATHLETE,
): CalendarSession[] {
  const out: CalendarSession[] = [];
  const monday = startOfWeek(start);
  let cursor = monday;
  let weekIdx = 0;
  while (cursor <= end) {
    const pattern = WEEK_PATTERN[weekIdx % WEEK_PATTERN.length] ?? [];
    pattern.forEach((daySessions, dayOffset) => {
      const date = addDays(cursor, dayOffset);
      daySessions.forEach((seed, sIdx) => {
        out.push({
          ...seed,
          id: `sess_${isoDate(date)}_${sIdx}_${seed.type}`,
          date: isoDate(date),
          athleteId,
        });
      });
    });
    cursor = addDays(cursor, 7);
    weekIdx += 1;
  }
  return out.filter((s) => {
    const d = parseISODate(s.date);
    return d >= start && d <= end;
  });
}

export function getWeekSummary(weekStart: Date): CalendarWeekSummary {
  const weekIdx = Math.floor(
    (weekStart.getTime() - startOfWeek(new Date()).getTime()) / (7 * 24 * 60 * 60 * 1000),
  );
  const safeIdx = ((weekIdx % WEEK_PATTERN.length) + WEEK_PATTERN.length) % WEEK_PATTERN.length;
  const pattern = WEEK_PATTERN[safeIdx] ?? [];

  let durationMin = 0;
  let distanceKm = 0;
  let sessions = 0;
  let tss = 0;
  const distribution = (['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const).map((day, i) => {
    const total = (pattern[i] ?? []).reduce((sum, s) => sum + (s.metrics.tss ?? 0), 0);
    return { day, tss: total };
  });

  for (const day of pattern) {
    for (const s of day) {
      durationMin += s.metrics.durationMin ?? 0;
      distanceKm += s.metrics.distanceKm ?? 0;
      sessions += 1;
      tss += s.metrics.tss ?? 0;
    }
  }

  const end = addDays(weekStart, 6);
  const sameMonth = weekStart.getMonth() === end.getMonth();
  const rangeLabel = sameMonth
    ? `${weekStart.getDate()} – ${end.getDate()} ${monthName(weekStart)}`
    : `${weekStart.getDate()} ${monthName(weekStart, true)} – ${end.getDate()} ${monthName(end, true)}`;

  return {
    weekNumber: isoWeekNumber(weekStart),
    rangeLabel,
    start: isoDate(weekStart),
    end: isoDate(end),
    totals: {
      durationMin,
      distanceKm: Math.round(distanceKm * 10) / 10,
      sessions,
      tss,
    },
    sikuFeedback: SIKU_FEEDBACKS[safeIdx % SIKU_FEEDBACKS.length],
    distribution,
  };
}

export function getSportLoadByDay(weekStart: Date): SportLoadByDay[] {
  const weekIdx = Math.floor(
    (weekStart.getTime() - startOfWeek(new Date()).getTime()) / (7 * 24 * 60 * 60 * 1000),
  );
  const safeIdx = ((weekIdx % WEEK_PATTERN.length) + WEEK_PATTERN.length) % WEEK_PATTERN.length;
  const pattern = WEEK_PATTERN[safeIdx] ?? [];
  return (['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const).map((day, i) => {
    const bySport: Partial<Record<CalendarSession['type'], number>> = {};
    let tss = 0;
    for (const s of pattern[i] ?? []) {
      const v = s.metrics.tss ?? 0;
      tss += v;
      bySport[s.type] = (bySport[s.type] ?? 0) + v;
    }
    return { day, tss, bySport };
  });
}

export function getCaloriesByDay(weekStart: Date): CaloriesByDay[] {
  const sport = getSportLoadByDay(weekStart);
  return sport.map((d) => ({
    day: d.day,
    kcal: Math.round(d.tss * 9.5 + 220),
  }));
}

export function getZoneDistribution(): ZoneDistribution[] {
  return [
    { zone: 'Z1', label: 'Recuperación', durationMin: 204, pct: 26 },
    { zone: 'Z2', label: 'Aeróbico', durationMin: 312, pct: 39 },
    { zone: 'Z3', label: 'Umbral', durationMin: 168, pct: 21 },
    { zone: 'Z4', label: 'Tempo', durationMin: 72, pct: 9 },
    { zone: 'Z5', label: 'VO2', durationMin: 36, pct: 5 },
  ];
}

export function getTrend6Weeks(currentWeekStart: Date): MetricsTrendPoint[] {
  const points: MetricsTrendPoint[] = [];
  for (let i = -5; i <= 0; i += 1) {
    const ws = addDays(currentWeekStart, i * 7);
    const sum = getWeekSummary(ws);
    points.push({
      weekNumber: sum.weekNumber,
      weekLabel: `S${sum.weekNumber}`,
      tss: sum.totals.tss,
      distanceKm: sum.totals.distanceKm,
      hours: Math.round((sum.totals.durationMin / 60) * 10) / 10,
    });
  }
  return points;
}

export function getSeasonProgress(): SeasonGoalProgress[] {
  return [
    { type: 'swimming', label: 'Natación', done: 68, goal: 120, unit: 'km' },
    { type: 'cycling', label: 'Ciclismo', done: 1820, goal: 3200, unit: 'km' },
    { type: 'running', label: 'Carrera', done: 412, goal: 780, unit: 'km' },
  ];
}
