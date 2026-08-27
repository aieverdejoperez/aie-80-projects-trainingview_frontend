// Mocks R016 Performance — datos sintéticos para visualizar la página
// completa sin backend. Todos los IDs y formas de los objetos siguen el spec
// del PRD §3.14 / UIUX §19. Cuando llegue el backend se sustituyen por
// llamadas a `/api/v1/performance/*` (ver registry · ON_DEMAND_SYNC.md).

import type { SportCode } from '@/features/onboarding/api/contracts';

// Re-export del tipo de dominio para que la capa UI del feature performance lo
// consuma desde lib/ (capa de datos del cliente) sin cruzar a features/onboarding
// (evita la violación B1 cross-feature; mismo patrón que calendar con calendar-types).
export type { SportCode } from '@/features/onboarding/api/contracts';

// ─── Period selector ────────────────────────────────────────────────────────
export type PerformancePeriodId = '7d' | '28d' | '90d' | '6m' | '1y' | 'all' | 'custom';

export interface PerformancePeriodOption {
  id: PerformancePeriodId;
  label: string;
  days: number | null;
}

export const PERFORMANCE_PERIODS: ReadonlyArray<PerformancePeriodOption> = [
  { id: '7d', label: '7 días', days: 7 },
  { id: '28d', label: '4 semanas', days: 28 },
  { id: '90d', label: '90 días', days: 90 },
  { id: '6m', label: '6 meses', days: 183 },
  { id: '1y', label: '1 año', days: 365 },
  { id: 'all', label: 'Histórico', days: null },
];

// ─── KPIs por deporte ───────────────────────────────────────────────────────
export interface KpiValue {
  label: string;
  value: string;
  unit?: string;
  delta?: number;
  trend?: 'up' | 'down' | 'flat';
  hint?: string;
}

export const KPI_BAND_BY_SPORT: Partial<Record<SportCode, KpiValue[]>> = {
  running: [
    { label: 'Distancia', value: '142', unit: 'km', delta: 12, trend: 'up' },
    { label: 'Duración', value: '14h 38’', delta: 8, trend: 'up' },
    { label: 'Sesiones', value: '18', delta: 2, trend: 'up' },
    {
      label: 'Carga (Load)',
      value: '912',
      delta: -4,
      trend: 'down',
      hint: 'sRPE × min',
    },
    { label: 'Adherencia', value: '92', unit: '%', delta: 3, trend: 'up' },
  ],
  cycling: [
    { label: 'Distancia', value: '624', unit: 'km', delta: 18, trend: 'up' },
    { label: 'Duración', value: '24h 12’', delta: 14, trend: 'up' },
    { label: 'Sesiones', value: '11', delta: 1, trend: 'up' },
    { label: 'LoadScore', value: '1248', delta: 9, trend: 'up' },
    { label: 'NP medio', value: '218', unit: 'W', delta: 4, trend: 'up' },
  ],
  swimming: [
    { label: 'Distancia', value: '24.6', unit: 'km', delta: 6, trend: 'up' },
    { label: 'Duración', value: '8h 50’', delta: 4, trend: 'up' },
    { label: 'Sesiones', value: '14', delta: 1, trend: 'up' },
    {
      label: 'CSS pace',
      value: '1:32',
      unit: '/100m',
      delta: -2,
      trend: 'up',
      hint: 'menor es mejor',
    },
    { label: 'SWOLF', value: '38', delta: -1, trend: 'up' },
  ],
  triathlon: [
    {
      label: 'Volumen total',
      value: '791',
      unit: 'km',
      delta: 15,
      trend: 'up',
    },
    { label: 'Duración', value: '47h 40’', delta: 11, trend: 'up' },
    { label: 'Sesiones', value: '43', delta: 4, trend: 'up' },
    { label: 'Carga combinada', value: '2974', delta: 7, trend: 'up' },
    { label: 'Adherencia', value: '88', unit: '%', delta: 1, trend: 'up' },
  ],
  strength: [
    { label: 'Volumen total', value: '38.4', unit: 't', delta: 6, trend: 'up' },
    { label: 'Sesiones', value: '12', delta: 0, trend: 'flat' },
    { label: 'Series', value: '184', delta: 11, trend: 'up' },
    { label: 'RPE medio', value: '7.4', delta: 0, trend: 'flat' },
    { label: '1RM Squat', value: '142', unit: 'kg', delta: 4, trend: 'up' },
  ],
  trail: [
    { label: 'Distancia', value: '78', unit: 'km', delta: 4, trend: 'up' },
    { label: 'Desnivel D+', value: '3 240', unit: 'm', delta: 12, trend: 'up' },
    { label: 'Duración', value: '11h 04’', delta: 8, trend: 'up' },
    { label: 'Sesiones', value: '7', delta: 0, trend: 'flat' },
    { label: 'GAP medio', value: '5:12', unit: '/km', delta: -3, trend: 'up' },
  ],
};

// ─── Volume chart (semanal · 12 semanas) ────────────────────────────────────
export interface WeeklyBucket {
  weekStartISO: string;
  weekLabel: string;
  distance_km: number;
  duration_min: number;
  sessions: number;
  loadScore: number;
  acwr: number;
}

const today = new Date();
function weekStartFromOffset(weeksAgo: number): Date {
  const d = new Date(today);
  d.setDate(d.getDate() - weeksAgo * 7);
  return d;
}
function fmtWeekLabel(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function buildWeeklySeries(sport: SportCode): WeeklyBucket[] {
  const seed = sport.charCodeAt(0) % 17;
  const out: WeeklyBucket[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = weekStartFromOffset(i);
    const base =
      sport === 'cycling' ? 110 : sport === 'running' ? 28 : sport === 'swimming' ? 4.2 : 12;
    const wave = Math.sin((i + seed) * 0.6) * (base * 0.35);
    const trend = i < 3 ? -base * 0.18 : i < 6 ? base * 0.12 : 0;
    const distance_km = Math.max(0, base + wave + trend + (seed % 3));
    const duration_min = distance_km * (sport === 'cycling' ? 2.5 : sport === 'swimming' ? 22 : 6);
    const sessions = Math.max(1, Math.round(2 + Math.sin((i + seed) * 0.4) * 1.5));
    const loadScore = Math.round(duration_min * (1.6 + Math.sin(i + seed) * 0.3));
    out.push({
      weekStartISO: d.toISOString().slice(0, 10),
      weekLabel: fmtWeekLabel(d),
      distance_km: Math.round(distance_km * 10) / 10,
      duration_min: Math.round(duration_min),
      sessions,
      loadScore,
      acwr: 0,
    });
  }
  // ACWR rolling — última / promedio 4 últimas
  for (let i = 0; i < out.length; i++) {
    const last = out[i]?.loadScore ?? 0;
    const window = out.slice(Math.max(0, i - 3), i + 1).map((w) => w.loadScore);
    const avg = window.reduce((a, b) => a + b, 0) / window.length;
    out[i]!.acwr = avg > 0 ? Math.round((last / avg) * 100) / 100 : 1;
  }
  return out;
}

// ─── Zone distribution ──────────────────────────────────────────────────────
export interface ZoneSlice {
  id: string;
  label: string;
  pct: number;
  colorVar: string;
}

// LA RAMPA DE ZONAS ES LA DEL TEMA, NO UNA PALETA PROPIA. Estos cortes llevaban unos
// oklch() inventados que no coincidían con `--color-zone-1..5` (la rampa que ya pinta la
// barra de zonas de Inicio y el panel de perfiles): la MISMA Z2 tenía un verde aquí y
// otro allí. Y las etiquetas van en el idioma del producto — «Easy/Endurance/Threshold»
// era el único rincón en inglés. El tema define 5 tokens: en ciclismo, Z6 y Z7 comparten
// el color tope (la familia «máximo») y se distinguen por su etiqueta.
export const ZONE_DISTRIBUTION_BY_SPORT: Partial<Record<SportCode, ZoneSlice[]>> = {
  running: [
    { id: 'z1', label: 'Z1 · Suave', pct: 38, colorVar: 'var(--color-zone-1)' },
    { id: 'z2', label: 'Z2 · Fondo', pct: 32, colorVar: 'var(--color-zone-2)' },
    { id: 'z3', label: 'Z3 · Tempo', pct: 18, colorVar: 'var(--color-zone-3)' },
    { id: 'z4', label: 'Z4 · Umbral', pct: 9, colorVar: 'var(--color-zone-4)' },
    { id: 'z5', label: 'Z5 · VO2máx', pct: 3, colorVar: 'var(--color-zone-5)' },
  ],
  cycling: [
    {
      id: 'z1',
      label: 'Z1 · Recuperación',
      pct: 22,
      colorVar: 'var(--color-zone-1)',
    },
    { id: 'z2', label: 'Z2 · Fondo', pct: 41, colorVar: 'var(--color-zone-2)' },
    { id: 'z3', label: 'Z3 · Tempo', pct: 18, colorVar: 'var(--color-zone-3)' },
    {
      id: 'z4',
      label: 'Z4 · Umbral',
      pct: 11,
      colorVar: 'var(--color-zone-4)',
    },
    { id: 'z5', label: 'Z5 · VO2máx', pct: 5, colorVar: 'var(--color-zone-5)' },
    {
      id: 'z6',
      label: 'Z6 · Anaeróbico',
      pct: 2,
      colorVar: 'var(--color-zone-5)',
    },
    {
      id: 'z7',
      label: 'Z7 · Neuromuscular',
      pct: 1,
      colorVar: 'var(--color-zone-5)',
    },
  ],
  swimming: [
    { id: 'z1', label: 'Z1 · Suave', pct: 35, colorVar: 'var(--color-zone-1)' },
    { id: 'z2', label: 'Z2 · Fondo', pct: 30, colorVar: 'var(--color-zone-2)' },
    {
      id: 'z3',
      label: 'Z3 · Umbral (CSS)',
      pct: 20,
      colorVar: 'var(--color-zone-3)',
    },
    {
      id: 'z4',
      label: 'Z4 · VO2máx',
      pct: 10,
      colorVar: 'var(--color-zone-4)',
    },
    { id: 'z5', label: 'Z5 · Sprint', pct: 5, colorVar: 'var(--color-zone-5)' },
  ],
};

// ─── Intensity zones (editable) ─────────────────────────────────────────────
export interface IntensityZone {
  id: string;
  label: string;
  shortLabel: string;
  fromPct: number;
  toPct: number;
  colorVar: string;
  description?: string;
}

export interface SportZoneSet {
  sport: SportCode;
  metric: 'pace' | 'power' | 'hr' | 'rpe';
  metricLabel: string;
  anchor: string;
  anchorValue: string;
  zones: IntensityZone[];
}

export const ZONE_SETS_BY_SPORT: Partial<Record<SportCode, SportZoneSet[]>> = {
  running: [
    {
      sport: 'running',
      metric: 'pace',
      metricLabel: 'Ritmo (pace)',
      anchor: 'Threshold pace',
      anchorValue: '4:08 /km',
      zones: [
        {
          id: 'r-pace-z1',
          label: 'Z1 · Easy',
          shortLabel: 'E',
          fromPct: 0,
          toPct: 75,
          colorVar: 'oklch(70% 0.10 220)',
          description: 'Recuperación activa',
        },
        {
          id: 'r-pace-z2',
          label: 'Z2 · Marathon',
          shortLabel: 'M',
          fromPct: 75,
          toPct: 87,
          colorVar: 'oklch(72% 0.13 145)',
          description: 'Aeróbico extensivo',
        },
        {
          id: 'r-pace-z3',
          label: 'Z3 · Threshold',
          shortLabel: 'T',
          fromPct: 87,
          toPct: 100,
          colorVar: 'oklch(80% 0.15 90)',
          description: 'Umbral lactato',
        },
        {
          id: 'r-pace-z4',
          label: 'Z4 · Interval',
          shortLabel: 'I',
          fromPct: 100,
          toPct: 110,
          colorVar: 'oklch(70% 0.18 40)',
          description: 'VO2max',
        },
        {
          id: 'r-pace-z5',
          label: 'Z5 · Repetition',
          shortLabel: 'R',
          fromPct: 110,
          toPct: 130,
          colorVar: 'oklch(58% 0.22 25)',
          description: 'Velocidad/economía',
        },
      ],
    },
    {
      sport: 'running',
      metric: 'hr',
      metricLabel: 'Frecuencia cardiaca',
      anchor: 'FC máx',
      anchorValue: '188 lpm',
      zones: [
        {
          id: 'r-hr-z1',
          label: 'Z1',
          shortLabel: 'Z1',
          fromPct: 50,
          toPct: 60,
          colorVar: 'oklch(70% 0.10 220)',
        },
        {
          id: 'r-hr-z2',
          label: 'Z2',
          shortLabel: 'Z2',
          fromPct: 60,
          toPct: 70,
          colorVar: 'oklch(72% 0.13 145)',
        },
        {
          id: 'r-hr-z3',
          label: 'Z3',
          shortLabel: 'Z3',
          fromPct: 70,
          toPct: 80,
          colorVar: 'oklch(80% 0.15 90)',
        },
        {
          id: 'r-hr-z4',
          label: 'Z4',
          shortLabel: 'Z4',
          fromPct: 80,
          toPct: 90,
          colorVar: 'oklch(70% 0.18 40)',
        },
        {
          id: 'r-hr-z5',
          label: 'Z5',
          shortLabel: 'Z5',
          fromPct: 90,
          toPct: 100,
          colorVar: 'oklch(58% 0.22 25)',
        },
      ],
    },
  ],
  cycling: [
    {
      sport: 'cycling',
      metric: 'power',
      metricLabel: 'Potencia (Modelo Topológico 13z SIKU)',
      anchor: 'CP',
      anchorValue: '268 W',
      zones: [
        {
          id: 'c-pwr-z1',
          label: 'Z1 · Active Recovery',
          shortLabel: 'AR',
          fromPct: 0,
          toPct: 55,
          colorVar: 'oklch(70% 0.10 220)',
        },
        {
          id: 'c-pwr-z2',
          label: 'Z2 · Endurance',
          shortLabel: 'EN',
          fromPct: 56,
          toPct: 75,
          colorVar: 'oklch(72% 0.13 145)',
        },
        {
          id: 'c-pwr-z3',
          label: 'Z3 · Tempo',
          shortLabel: 'TE',
          fromPct: 76,
          toPct: 90,
          colorVar: 'oklch(78% 0.15 110)',
        },
        {
          id: 'c-pwr-z4',
          label: 'Z4 · Threshold',
          shortLabel: 'LT',
          fromPct: 91,
          toPct: 105,
          colorVar: 'oklch(80% 0.16 80)',
        },
        {
          id: 'c-pwr-z5',
          label: 'Z5 · VO2max',
          shortLabel: 'V',
          fromPct: 106,
          toPct: 120,
          colorVar: 'oklch(70% 0.18 40)',
        },
        {
          id: 'c-pwr-z6',
          label: 'Z6 · Anaerobic',
          shortLabel: 'A',
          fromPct: 121,
          toPct: 150,
          colorVar: 'oklch(60% 0.21 25)',
        },
        {
          id: 'c-pwr-z7',
          label: 'Z7 · Neuromuscular',
          shortLabel: 'N',
          fromPct: 151,
          toPct: 200,
          colorVar: 'oklch(48% 0.20 15)',
        },
      ],
    },
    {
      sport: 'cycling',
      metric: 'hr',
      metricLabel: 'Frecuencia cardiaca',
      anchor: 'FC umbral',
      anchorValue: '172 lpm',
      zones: [
        {
          id: 'c-hr-z1',
          label: 'Z1',
          shortLabel: 'Z1',
          fromPct: 0,
          toPct: 81,
          colorVar: 'oklch(70% 0.10 220)',
        },
        {
          id: 'c-hr-z2',
          label: 'Z2',
          shortLabel: 'Z2',
          fromPct: 82,
          toPct: 88,
          colorVar: 'oklch(72% 0.13 145)',
        },
        {
          id: 'c-hr-z3',
          label: 'Z3',
          shortLabel: 'Z3',
          fromPct: 89,
          toPct: 93,
          colorVar: 'oklch(78% 0.15 110)',
        },
        {
          id: 'c-hr-z4',
          label: 'Z4',
          shortLabel: 'Z4',
          fromPct: 94,
          toPct: 105,
          colorVar: 'oklch(80% 0.16 80)',
        },
        {
          id: 'c-hr-z5',
          label: 'Z5',
          shortLabel: 'Z5',
          fromPct: 106,
          toPct: 130,
          colorVar: 'oklch(58% 0.22 25)',
        },
      ],
    },
  ],
  swimming: [
    {
      sport: 'swimming',
      metric: 'pace',
      metricLabel: 'Ritmo (CSS · /100m)',
      anchor: 'CSS',
      anchorValue: '1:32 /100m',
      zones: [
        {
          id: 's-pace-z1',
          label: 'Z1 · Easy',
          shortLabel: 'E',
          fromPct: 0,
          toPct: 80,
          colorVar: 'oklch(70% 0.10 220)',
        },
        {
          id: 's-pace-z2',
          label: 'Z2 · Endurance',
          shortLabel: 'EN',
          fromPct: 80,
          toPct: 90,
          colorVar: 'oklch(72% 0.13 175)',
        },
        {
          id: 's-pace-z3',
          label: 'Z3 · Threshold',
          shortLabel: 'TH',
          fromPct: 90,
          toPct: 100,
          colorVar: 'oklch(80% 0.15 90)',
        },
        {
          id: 's-pace-z4',
          label: 'Z4 · VO2max',
          shortLabel: 'V',
          fromPct: 100,
          toPct: 110,
          colorVar: 'oklch(70% 0.18 40)',
        },
        {
          id: 's-pace-z5',
          label: 'Z5 · Sprint',
          shortLabel: 'S',
          fromPct: 110,
          toPct: 130,
          colorVar: 'oklch(58% 0.22 25)',
        },
      ],
    },
  ],
};

// ─── Intensity profiles (perfiles de intensidad del atleta) ────────────────
// Un atleta puede mantener varios perfiles de intensidad, cada uno con su
// propio set completo de zonas + datos fisiológicos por deporte. Casos de
// uso: snapshot histórico (pretemporada), bloque dedicado a un deporte,
// régimen sin equipamiento, etc.

export interface IntensityProfile {
  id: string;
  name: string;
  description?: string;
  isDefault: boolean;
  sportsConfigured: SportCode[];
  updatedAt: string;
}

export const INTENSITY_PROFILES: IntensityProfile[] = [
  {
    id: 'profile-main',
    name: 'Perfil principal',
    description: 'Todos los deportes · valores actuales',
    isDefault: true,
    sportsConfigured: ['running', 'cycling', 'swimming', 'triathlon', 'strength'],
    updatedAt: '2026-04-12',
  },
  {
    id: 'profile-pre-2025',
    name: 'Pretemporada 2025',
    description: 'Snapshot histórico · 4 deportes',
    isDefault: false,
    sportsConfigured: ['running', 'cycling', 'swimming', 'triathlon'],
    updatedAt: '2025-09-08',
  },
  {
    id: 'profile-running-only',
    name: 'Solo carrera',
    description: 'Bloque exclusivo de running · maratón Sevilla',
    isDefault: false,
    sportsConfigured: ['running'],
    updatedAt: '2026-01-22',
  },
];

// ─── Zone matrix multi-métrica por deporte ──────────────────────────────────
// Cada deporte define qué columnas (métricas) componen su tabla de zonas y
// qué valor concreto representa cada zona en cada columna. Esto sustituye
// al modelo "una tabla por métrica" del legacy `ZONE_SETS_BY_SPORT`.

export interface ZoneMatrixMetric {
  /** Clave única para casar con `row.values[metric.key]`. */
  key: string;
  /** Etiqueta corta (header de columna). */
  label: string;
  /** Unidad mostrada en el header (/km, lpm, spm, W, …). */
  unit?: string;
  /** Pista al usuario. */
  hint?: string;
  /** Anclaje (ej. "Threshold pace 4:08 /km") — info contextual. */
  anchor?: string;
  /** Cuándo el valor menor es mejor (pace running) — para tinte UX futuro. */
  invertScale?: boolean;
}

export interface ZoneMatrixRow {
  id: string;
  shortLabel: string;
  label: string;
  colorVar: string;
  description?: string;
  /** Mapa metric.key → string con el rango formateado. */
  values: Record<string, string>;
}

export interface SportZoneMatrix {
  sport: SportCode;
  metrics: ZoneMatrixMetric[];
  rows: ZoneMatrixRow[];
}

export const ZONE_MATRIX_BY_SPORT: Partial<Record<SportCode, SportZoneMatrix>> = {
  running: {
    sport: 'running',
    metrics: [
      {
        key: 'pace',
        label: 'Ritmo',
        unit: '/km',
        anchor: 'Threshold 4:08 /km',
        invertScale: true,
      },
      { key: 'hr', label: 'FC', unit: 'lpm', anchor: 'FC máx 188 lpm' },
      {
        key: 'cad',
        label: 'Cadencia',
        unit: 'spm',
        anchor: 'Óptimo 175 spm',
      },
      { key: 'pwr', label: 'Potencia', unit: 'W', anchor: 'Threshold 245 W' },
    ],
    rows: [
      {
        id: 'r-z1',
        shortLabel: 'E',
        label: 'Z1 · Easy',
        description: 'Recuperación activa',
        colorVar: 'oklch(70% 0.10 220)',
        values: { pace: '> 5:30', hr: '< 113', cad: '160-170', pwr: '< 175' },
      },
      {
        id: 'r-z2',
        shortLabel: 'M',
        label: 'Z2 · Marathon',
        description: 'Aeróbico extensivo',
        colorVar: 'oklch(72% 0.13 145)',
        values: {
          pace: '4:55 → 5:30',
          hr: '113 → 132',
          cad: '165-175',
          pwr: '175 → 220',
        },
      },
      {
        id: 'r-z3',
        shortLabel: 'T',
        label: 'Z3 · Threshold',
        description: 'Umbral lactato',
        colorVar: 'oklch(80% 0.15 90)',
        values: {
          pace: '4:25 → 4:55',
          hr: '132 → 150',
          cad: '170-180',
          pwr: '220 → 260',
        },
      },
      {
        id: 'r-z4',
        shortLabel: 'I',
        label: 'Z4 · Interval',
        description: 'VO₂max',
        colorVar: 'oklch(70% 0.18 40)',
        values: {
          pace: '4:00 → 4:25',
          hr: '150 → 169',
          cad: '175-185',
          pwr: '260 → 310',
        },
      },
      {
        id: 'r-z5',
        shortLabel: 'R',
        label: 'Z5 · Repetition',
        description: 'Velocidad / economía',
        colorVar: 'oklch(58% 0.22 25)',
        values: { pace: '< 4:00', hr: '> 169', cad: '> 180', pwr: '> 310' },
      },
    ],
  },
  cycling: {
    sport: 'cycling',
    metrics: [
      {
        key: 'pace',
        label: 'Ritmo',
        unit: 'min/km',
        anchor: 'Velocidad expresada como pace · mm:ss',
        invertScale: true,
      },
      { key: 'pwr', label: 'Potencia', unit: 'W', anchor: 'CP 268 W' },
      { key: 'hr', label: 'FC', unit: 'lpm', anchor: 'FC umbral 172 lpm' },
      { key: 'cad', label: 'Cadencia', unit: 'rpm', anchor: 'Óptimo 90 rpm' },
    ],
    rows: [
      {
        id: 'c-z1',
        shortLabel: 'AR',
        label: 'Z1 · Active Recovery',
        colorVar: 'oklch(70% 0.10 220)',
        values: { pace: '> 2:24', pwr: '< 147', hr: '< 139', cad: '70-80' },
      },
      {
        id: 'c-z2',
        shortLabel: 'EN',
        label: 'Z2 · Endurance',
        colorVar: 'oklch(72% 0.13 145)',
        values: {
          pace: '2:00 → 2:24',
          pwr: '150 → 201',
          hr: '141 → 151',
          cad: '80-95',
        },
      },
      {
        id: 'c-z3',
        shortLabel: 'TE',
        label: 'Z3 · Tempo',
        colorVar: 'oklch(78% 0.15 110)',
        values: {
          pace: '1:46 → 2:00',
          pwr: '203 → 241',
          hr: '153 → 160',
          cad: '85-95',
        },
      },
      {
        id: 'c-z4',
        shortLabel: 'LT',
        label: 'Z4 · Threshold',
        colorVar: 'oklch(80% 0.16 80)',
        values: {
          pace: '1:35 → 1:46',
          pwr: '244 → 281',
          hr: '162 → 181',
          cad: '90-100',
        },
      },
      {
        id: 'c-z5',
        shortLabel: 'V',
        label: 'Z5 · VO₂max',
        colorVar: 'oklch(70% 0.18 40)',
        values: {
          pace: '1:26 → 1:35',
          pwr: '284 → 322',
          hr: '> 182',
          cad: '95-105',
        },
      },
      {
        id: 'c-z6',
        shortLabel: 'A',
        label: 'Z6 · Anaerobic',
        colorVar: 'oklch(60% 0.21 25)',
        values: {
          pace: '1:15 → 1:26',
          pwr: '324 → 402',
          hr: '— máx',
          cad: '100-110',
        },
      },
      {
        id: 'c-z7',
        shortLabel: 'N',
        label: 'Z7 · Neuromuscular',
        colorVar: 'oklch(48% 0.20 15)',
        values: { pace: '< 1:15', pwr: '> 405', hr: '— máx', cad: '> 110' },
      },
    ],
  },
  swimming: {
    sport: 'swimming',
    metrics: [
      {
        key: 'pace',
        label: 'Ritmo',
        unit: '/100m',
        anchor: 'CSS 1:32 /100m',
        invertScale: true,
      },
      { key: 'hr', label: 'FC', unit: 'lpm', anchor: 'FC máx 178 lpm' },
      {
        key: 'stroke',
        label: 'Brazadas',
        unit: '/25m',
        anchor: 'Óptimo 20-22',
      },
      { key: 'swolf', label: 'SWOLF', anchor: 'Objetivo 36' },
    ],
    rows: [
      {
        id: 's-z1',
        shortLabel: 'E',
        label: 'Z1 · Easy',
        description: 'Técnica · soltura',
        colorVar: 'oklch(70% 0.10 220)',
        values: {
          pace: '> 1:55',
          hr: '< 124',
          stroke: '18-22',
          swolf: '< 38',
        },
      },
      {
        id: 's-z2',
        shortLabel: 'EN',
        label: 'Z2 · Endurance',
        colorVar: 'oklch(72% 0.13 175)',
        values: {
          pace: '1:42 → 1:55',
          hr: '124 → 142',
          stroke: '20-23',
          swolf: '38 → 42',
        },
      },
      {
        id: 's-z3',
        shortLabel: 'TH',
        label: 'Z3 · Threshold',
        description: 'Umbral CSS',
        colorVar: 'oklch(80% 0.15 90)',
        values: {
          pace: '1:32 → 1:42',
          hr: '142 → 160',
          stroke: '21-24',
          swolf: '42 → 46',
        },
      },
      {
        id: 's-z4',
        shortLabel: 'V',
        label: 'Z4 · VO₂max',
        colorVar: 'oklch(70% 0.18 40)',
        values: {
          pace: '1:23 → 1:32',
          hr: '160 → 169',
          stroke: '22-26',
          swolf: '46 → 50',
        },
      },
      {
        id: 's-z5',
        shortLabel: 'S',
        label: 'Z5 · Sprint',
        colorVar: 'oklch(58% 0.22 25)',
        values: {
          pace: '< 1:23',
          hr: '> 169',
          stroke: '24-28',
          swolf: '> 50',
        },
      },
    ],
  },
  triathlon: {
    sport: 'triathlon',
    metrics: [
      { key: 'pace_run', label: 'Ritmo run', unit: '/km', invertScale: true },
      { key: 'pwr_bike', label: 'Pot. bici', unit: 'W' },
      {
        key: 'pace_swim',
        label: 'Pace swim',
        unit: '/100m',
        invertScale: true,
      },
      { key: 'hr', label: 'FC', unit: 'lpm' },
    ],
    rows: [
      {
        id: 't-z1',
        shortLabel: 'E',
        label: 'Z1 · Easy',
        colorVar: 'oklch(70% 0.10 220)',
        values: {
          pace_run: '> 5:30',
          pwr_bike: '< 147',
          pace_swim: '> 1:55',
          hr: '< 113',
        },
      },
      {
        id: 't-z2',
        shortLabel: 'EN',
        label: 'Z2 · Endurance',
        colorVar: 'oklch(72% 0.13 145)',
        values: {
          pace_run: '4:55 → 5:30',
          pwr_bike: '150 → 201',
          pace_swim: '1:42 → 1:55',
          hr: '113 → 132',
        },
      },
      {
        id: 't-z3',
        shortLabel: 'TH',
        label: 'Z3 · Threshold',
        colorVar: 'oklch(80% 0.15 90)',
        values: {
          pace_run: '4:25 → 4:55',
          pwr_bike: '244 → 281',
          pace_swim: '1:32 → 1:42',
          hr: '132 → 150',
        },
      },
      {
        id: 't-z4',
        shortLabel: 'V',
        label: 'Z4 · VO₂max',
        colorVar: 'oklch(70% 0.18 40)',
        values: {
          pace_run: '4:00 → 4:25',
          pwr_bike: '284 → 322',
          pace_swim: '1:23 → 1:32',
          hr: '150 → 169',
        },
      },
      {
        id: 't-z5',
        shortLabel: 'R',
        label: 'Z5 · Repetition',
        colorVar: 'oklch(58% 0.22 25)',
        values: {
          pace_run: '< 4:00',
          pwr_bike: '> 405',
          pace_swim: '< 1:23',
          hr: '> 169',
        },
      },
    ],
  },
};

// ─── Sport profile (CP, FTHR, CSS, VDOT, ...) ──────────────────────────────
export interface SportProfileField {
  key: string;
  label: string;
  value: string | number;
  unit?: string;
  hint?: string;
  editable?: boolean;
}

export const SPORT_PROFILE_BY_SPORT: Partial<Record<SportCode, SportProfileField[]>> = {
  running: [
    {
      key: 'vdot',
      label: 'VDOT',
      value: 53,
      hint: 'Capacidad aeróbica (Daniels)',
      editable: true,
    },
    {
      key: 'thr_pace',
      label: 'Threshold pace',
      value: '4:08',
      unit: '/km',
      editable: true,
    },
    {
      key: 'hr_max',
      label: 'FC máxima',
      value: 188,
      unit: 'lpm',
      editable: true,
    },
    {
      key: 'hr_rest',
      label: 'FC reposo',
      value: 48,
      unit: 'lpm',
      editable: true,
    },
    { key: 'weight', label: 'Peso', value: 72, unit: 'kg', editable: true },
    {
      key: 'vo2max',
      label: 'VO₂max estimado',
      value: 58.4,
      unit: 'ml/kg/min',
      hint: 'Calculado · Cooper',
      editable: false,
    },
  ],
  cycling: [
    { key: 'cp', label: 'CP', value: 268, unit: 'W', editable: true },
    {
      key: 'fthr',
      label: 'FC umbral',
      value: 172,
      unit: 'lpm',
      editable: true,
    },
    {
      key: 'hr_max',
      label: 'FC máxima',
      value: 188,
      unit: 'lpm',
      editable: true,
    },
    {
      key: 'wkg',
      label: 'W/kg umbral',
      value: 3.72,
      hint: 'CP / peso',
      editable: false,
    },
    {
      key: 'np_test',
      label: 'NP test 20’',
      value: 282,
      unit: 'W',
      editable: false,
    },
    { key: 'weight', label: 'Peso', value: 72, unit: 'kg', editable: true },
  ],
  swimming: [
    { key: 'css', label: 'CSS', value: '1:32', unit: '/100m', editable: true },
    { key: 'css_400', label: 'Test 400m', value: '6:18', editable: true },
    { key: 'css_200', label: 'Test 200m', value: '2:58', editable: true },
    {
      key: 'hr_max',
      label: 'FC máxima',
      value: 178,
      unit: 'lpm',
      editable: true,
    },
    {
      key: 'swolf_avg',
      label: 'SWOLF medio',
      value: 38,
      hint: 'Crol · 25m',
      editable: false,
    },
  ],
  triathlon: [
    { key: 'cp', label: 'CP', value: 268, unit: 'W', editable: true },
    {
      key: 'thr_pace',
      label: 'Run threshold',
      value: '4:08',
      unit: '/km',
      editable: true,
    },
    { key: 'css', label: 'CSS', value: '1:32', unit: '/100m', editable: true },
    {
      key: 'hr_max',
      label: 'FC máxima',
      value: 188,
      unit: 'lpm',
      editable: true,
    },
    { key: 'weight', label: 'Peso', value: 72, unit: 'kg', editable: true },
  ],
  strength: [
    {
      key: 'sq_1rm',
      label: 'Squat 1RM',
      value: 142,
      unit: 'kg',
      editable: true,
    },
    {
      key: 'bp_1rm',
      label: 'Bench 1RM',
      value: 95,
      unit: 'kg',
      editable: true,
    },
    {
      key: 'dl_1rm',
      label: 'Deadlift 1RM',
      value: 168,
      unit: 'kg',
      editable: true,
    },
    {
      key: 'op_1rm',
      label: 'Overhead press 1RM',
      value: 62,
      unit: 'kg',
      editable: true,
    },
    { key: 'weight', label: 'Peso', value: 72, unit: 'kg', editable: true },
  ],
  trail: [
    {
      key: 'thr_pace',
      label: 'Threshold pace',
      value: '4:48',
      unit: '/km',
      editable: true,
    },
    {
      key: 'gap_thr',
      label: 'Threshold GAP',
      value: '4:18',
      unit: '/km',
      hint: 'Pace ajustado a desnivel',
      editable: false,
    },
    {
      key: 'fthr',
      label: 'FC umbral',
      value: 172,
      unit: 'lpm',
      editable: true,
    },
    { key: 'weight', label: 'Peso', value: 72, unit: 'kg', editable: true },
    {
      key: 'pole_use',
      label: 'Uso de bastones',
      value: 'Subidas largas',
      editable: true,
    },
  ],
};

// ─── Best efforts / ritmos (PRs) ────────────────────────────────────────────
export interface BestEffort {
  id: string;
  distance: string;
  bestTime: string;
  bestPace?: string;
  date: string;
  sessionId?: string;
  source: 'activity' | 'manual';
  delta?: number;
}

export const BEST_EFFORTS_BY_SPORT: Partial<Record<SportCode, BestEffort[]>> = {
  running: [
    {
      id: 'r-1k',
      distance: '1K',
      bestTime: '3:14',
      bestPace: '3:14 /km',
      date: '2026-04-08',
      source: 'activity',
      delta: -2,
    },
    {
      id: 'r-5k',
      distance: '5K',
      bestTime: '17:42',
      bestPace: '3:32 /km',
      date: '2026-03-21',
      source: 'activity',
      delta: -8,
    },
    {
      id: 'r-10k',
      distance: '10K',
      bestTime: '37:08',
      bestPace: '3:43 /km',
      date: '2026-04-12',
      source: 'activity',
      delta: -22,
    },
    {
      id: 'r-21k',
      distance: 'Media maratón',
      bestTime: '1:23:56',
      bestPace: '3:58 /km',
      date: '2025-11-09',
      source: 'manual',
      delta: -45,
    },
    {
      id: 'r-42k',
      distance: 'Maratón',
      bestTime: '2:58:41',
      bestPace: '4:14 /km',
      date: '2025-04-21',
      source: 'manual',
      delta: -180,
    },
  ],
  cycling: [
    {
      id: 'c-5min',
      distance: '5 min power',
      bestTime: '378 W',
      date: '2026-03-30',
      source: 'activity',
      delta: 6,
    },
    {
      id: 'c-20min',
      distance: '20 min power',
      bestTime: '282 W',
      date: '2026-04-04',
      source: 'activity',
      delta: 4,
    },
    {
      id: 'c-60min',
      distance: '60 min power',
      bestTime: '244 W',
      date: '2026-03-17',
      source: 'activity',
      delta: 2,
    },
    {
      id: 'c-distance',
      distance: 'Distancia (1d)',
      bestTime: '178 km',
      date: '2025-09-12',
      source: 'manual',
      delta: 0,
    },
  ],
  swimming: [
    {
      id: 's-100',
      distance: '100m',
      bestTime: '1:09',
      date: '2026-04-15',
      source: 'activity',
      delta: -1,
    },
    {
      id: 's-200',
      distance: '200m',
      bestTime: '2:34',
      date: '2026-04-02',
      source: 'activity',
      delta: -2,
    },
    {
      id: 's-400',
      distance: '400m',
      bestTime: '5:36',
      date: '2026-03-28',
      source: 'activity',
      delta: -4,
    },
    {
      id: 's-1500',
      distance: '1500m',
      bestTime: '22:18',
      date: '2025-12-10',
      source: 'manual',
      delta: -28,
    },
  ],
};

// ─── Evolution chart ────────────────────────────────────────────────────────
export interface EvolutionPoint {
  date: string;
  value: number;
  isPR?: boolean;
}

export function buildEvolutionSeries(distance: string): EvolutionPoint[] {
  const points: EvolutionPoint[] = [];
  const seed = distance.length;
  let value = 230 - seed * 4;
  for (let i = 18; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i * 14);
    const noise = Math.sin(i * 0.7 + seed) * 4;
    value = value - 0.6 + noise;
    points.push({
      date: d.toISOString().slice(0, 10),
      value: Math.round(value * 10) / 10,
    });
  }
  // Marcar el mínimo como PR
  const minIdx = points.reduce(
    (acc, p, i) => (p.value < (points[acc]?.value ?? Number.POSITIVE_INFINITY) ? i : acc),
    0,
  );
  points[minIdx]!.isPR = true;
  return points;
}

// ─── Readiness Tridimensional (Banister desacoplado) ─────────────────────────
export interface ReadinessPoint {
  date: string;
  neuromuscular: number;
  cardiovascular: number;
  metabolic: number;
}

export function buildReadiness(): ReadinessPoint[] {
  const out: ReadinessPoint[] = [];
  // Semillas para cada eje (simulando que responden diferente)
  let nmLoad = 40;
  let nmFat = 30;
  let cvLoad = 45;
  let cvFat = 35;
  let mbLoad = 38;
  let mbFat = 40;

  for (let i = 89; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);

    // Carga del día (randomizada pero con tendencia)
    const baseLoad = 50 + Math.sin(i * 0.18) * 30 + Math.random() * 20;

    // Cada sistema tiene su propia respuesta a la misma carga (heterocronía)
    // Constantes de recuperación distintas:
    // NM recupera rápido pero se fatiga mucho
    nmLoad = nmLoad + (baseLoad * 1.2 - nmLoad) / 30;
    nmFat = nmFat + (baseLoad * 1.5 - nmFat) / 5;

    // CV es más estable
    cvLoad = cvLoad + (baseLoad * 0.9 - cvLoad) / 42;
    cvFat = cvFat + (baseLoad * 0.8 - cvFat) / 7;

    // Metabólico tarda en asimilar pero la fatiga dura más
    mbLoad = mbLoad + (baseLoad * 1.0 - mbLoad) / 35;
    mbFat = mbFat + (baseLoad * 1.1 - mbFat) / 11;

    // La 'forma' o Readiness es la diferencia entre Fitness y Fatiga en cada eje
    out.push({
      date: d.toISOString().slice(0, 10),
      neuromuscular: Math.round((nmLoad - nmFat) * 10) / 10,
      cardiovascular: Math.round((cvLoad - cvFat) * 10) / 10,
      metabolic: Math.round((mbLoad - mbFat) * 10) / 10,
    });
  }
  return out;
}

// ─── Goals ───────────────────────────────────────────────────────────────────
export type GoalType =
  | 'volume'
  | 'sessions'
  | 'frequency'
  | 'intensity'
  | 'pace'
  | 'personal_record'
  | 'event_completion';

export type GoalStatus = 'active' | 'paused' | 'finished' | 'abandoned';

export interface Goal {
  id: string;
  type: GoalType;
  sport: SportCode;
  title: string;
  description: string;
  targetValue: string;
  currentValue: string;
  progressPct: number;
  deadline: string;
  status: GoalStatus;
  source: 'self' | 'platform' | 'coach';
}

export const MOCK_GOALS: Goal[] = [
  {
    id: 'g-1',
    type: 'volume',
    sport: 'running',
    title: '600 km en 2026',
    description: 'Volumen anual de carrera',
    targetValue: '600 km',
    currentValue: '142 km',
    progressPct: 24,
    deadline: '2026-12-31',
    status: 'active',
    source: 'self',
  },
  {
    id: 'g-2',
    type: 'personal_record',
    sport: 'running',
    title: 'Bajar de 36:00 en 10K',
    description: 'PR objetivo competición Aldea Marathon',
    targetValue: '35:59',
    currentValue: '37:08',
    progressPct: 62,
    deadline: '2026-06-15',
    status: 'active',
    source: 'self',
  },
  {
    id: 'g-3',
    type: 'event_completion',
    sport: 'triathlon',
    title: 'Half-Ironman Mallorca',
    description: 'Completar bajo 5h30',
    targetValue: '5:30:00',
    currentValue: '—',
    progressPct: 18,
    deadline: '2026-09-21',
    status: 'active',
    source: 'self',
  },
  {
    id: 'g-4',
    type: 'frequency',
    sport: 'cycling',
    title: '4 sesiones/semana en bici',
    description: 'Consistencia mensual',
    targetValue: '4 / sem',
    currentValue: '3.1 / sem',
    progressPct: 78,
    deadline: '2026-05-31',
    status: 'active',
    source: 'platform',
  },
];

// ─── Achievements ───────────────────────────────────────────────────────────
export interface Achievement {
  id: string;
  category: 'onboarding' | 'training' | 'social' | 'integration' | 'competition';
  title: string;
  description: string;
  tier: 'unique' | 'bronze' | 'silver' | 'gold' | 'diamond';
  unlocked: boolean;
  unlockedAt?: string;
  progressPct?: number;
}

export const MOCK_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'a1',
    category: 'onboarding',
    title: 'Bienvenido',
    description: 'Completa el onboarding',
    tier: 'unique',
    unlocked: true,
    unlockedAt: '2025-09-01',
  },
  {
    id: 'a2',
    category: 'training',
    title: 'Maratoniano',
    description: 'Completa 42.2 km en una sesión',
    tier: 'gold',
    unlocked: true,
    unlockedAt: '2025-04-21',
  },
  {
    id: 'a3',
    category: 'training',
    title: '100 sesiones',
    description: 'Completa 100 sesiones planificadas',
    tier: 'silver',
    unlocked: true,
    unlockedAt: '2026-01-14',
  },
  {
    id: 'a4',
    category: 'training',
    title: 'Streak 30 días',
    description: 'Entrena 30 días consecutivos',
    tier: 'gold',
    unlocked: false,
    progressPct: 76,
  },
  {
    id: 'a5',
    category: 'integration',
    title: 'Conectado',
    description: 'Sincroniza Garmin/Strava',
    tier: 'unique',
    unlocked: true,
    unlockedAt: '2025-09-02',
  },
  {
    id: 'a6',
    category: 'social',
    title: 'Embajador',
    description: 'Invita a 5 atletas',
    tier: 'silver',
    unlocked: false,
    progressPct: 40,
  },
  {
    id: 'a7',
    category: 'competition',
    title: 'Sub-3 maratón',
    description: 'Completa una maratón en menos de 3:00',
    tier: 'diamond',
    unlocked: true,
    unlockedAt: '2025-04-21',
  },
  {
    id: 'a8',
    category: 'training',
    title: 'CP +5%',
    description: 'Mejora tu CP un 5% en 4 semanas',
    tier: 'bronze',
    unlocked: true,
    unlockedAt: '2026-02-08',
  },
];

// ─── Adherence / consistency ────────────────────────────────────────────────
export interface AdherenceData {
  adherencePct: number;
  consistencyPct: number;
  plannedSessions: number;
  completedSessions: number;
  missedSessions: number;
  daysActive: number;
  daysTotal: number;
}

export const ADHERENCE_DATA: AdherenceData = {
  adherencePct: 92,
  consistencyPct: 78,
  plannedSessions: 26,
  completedSessions: 24,
  missedSessions: 2,
  daysActive: 22,
  daysTotal: 28,
};

// ─── Streak counter ─────────────────────────────────────────────────────────
export const STREAK_DAYS = 23;
export const STREAK_BEST = 47;
