// SIKU Session Editor — fixtures + catálogos in-memory.
// Cuando el backend esté listo, esto se sustituye por respuestas tipadas del contrato.

import type { AthleteOption, SeasonOption } from './calendar-types';
import type {
  ChatMessage,
  IntensityZoneProfile,
  MaterialProfile,
  SessionBlock,
  SessionDraft,
  SportProfileOption,
} from './session-editor-types';

// ─── Atletas / temporadas (subset coherente con calendar-mocks) ─────
export const MOCK_ATHLETES: ReadonlyArray<AthleteOption> = [
  {
    id: 'marti',
    name: 'Marti Verdejo Amengual',
    role: 'Atleta',
    avatarColor: 'oklch(62% 0.18 245)',
  },
  {
    id: 'laia',
    name: 'Laia Roca',
    role: 'Atleta',
    avatarColor: 'oklch(64% 0.16 145)',
  },
  {
    id: 'nico',
    name: 'Nico Vidal',
    role: 'Atleta',
    avatarColor: 'oklch(66% 0.16 55)',
  },
];

export const MOCK_SEASONS: ReadonlyArray<SeasonOption> = [
  {
    id: 'tri-2024',
    name: 'Temporada 2024 TRI',
    sport: 'triathlon',
    startDate: '2024-09-01',
    endDate: '2025-08-31',
    goal: { name: 'IM 70.3 Mallorca', date: '2025-05-11' },
  },
  {
    id: 'tri-2025',
    name: 'Temporada 2025 TRI',
    sport: 'triathlon',
    startDate: '2025-09-01',
    endDate: '2026-08-31',
    goal: { name: 'IM Barcelona', date: '2026-10-04' },
  },
];

// ─── Catálogos del SportProfileBar ──────────────────────────────────
export const SPORT_OPTIONS: ReadonlyArray<SportProfileOption> = [
  { id: 'swimming', label: 'Natación' },
  { id: 'cycling', label: 'Ciclismo' },
  { id: 'running', label: 'Carrera' },
  { id: 'strength', label: 'Fuerza' },
  { id: 'brick', label: 'Triatlón' },
  { id: 'mobility', label: 'Movilidad' },
];

export const SPECIFIC_SPORT_OPTIONS: Record<string, ReadonlyArray<SportProfileOption>> = {
  swimming: [
    { id: 'pool-25', label: 'Piscina 25m' },
    { id: 'pool-50', label: 'Piscina 50m' },
    { id: 'open-water', label: 'Aguas abiertas' },
  ],
  cycling: [
    { id: 'road', label: 'Carretera' },
    { id: 'mtb', label: 'MTB' },
    { id: 'trainer', label: 'Rodillo' },
    { id: 'gravel', label: 'Gravel' },
  ],
  running: [
    { id: 'road', label: 'Asfalto' },
    { id: 'trail', label: 'Trail' },
    { id: 'track', label: 'Pista' },
    { id: 'treadmill', label: 'Cinta' },
  ],
  strength: [
    { id: 'gym', label: 'Gimnasio' },
    { id: 'home', label: 'Casa' },
    { id: 'crossfit', label: 'CrossFit' },
  ],
  brick: [
    { id: 'bike-run', label: 'Bici → Carrera' },
    { id: 'swim-bike', label: 'Natación → Bici' },
  ],
  mobility: [
    { id: 'yoga', label: 'Yoga' },
    { id: 'stretching', label: 'Estiramientos' },
  ],
};

export const INTENSITY_PROFILES: ReadonlyArray<IntensityZoneProfile> = [
  {
    id: 'swim-pace-pool',
    label: 'Pace · Piscina (1:30/100m UT)',
    zones: [
      { zone: 'Z1', label: 'Recovery', paceLow: '1:45', paceHigh: '1:35' },
      { zone: 'Z2', label: 'Endurance', paceLow: '1:35', paceHigh: '1:28' },
      { zone: 'Z3', label: 'Tempo', paceLow: '1:28', paceHigh: '1:22' },
      { zone: 'Z4', label: 'Threshold', paceLow: '1:22', paceHigh: '1:18' },
      { zone: 'Z5', label: 'VO2', paceLow: '1:18', paceHigh: '1:12' },
    ],
  },
  {
    id: 'swim-hr',
    label: 'Frecuencia cardiaca · 5 zonas',
    zones: [
      { zone: 'Z1', label: 'Recovery', hrLow: 110, hrHigh: 130 },
      { zone: 'Z2', label: 'Endurance', hrLow: 130, hrHigh: 145 },
      { zone: 'Z3', label: 'Tempo', hrLow: 145, hrHigh: 160 },
      { zone: 'Z4', label: 'Threshold', hrLow: 160, hrHigh: 175 },
      { zone: 'Z5', label: 'VO2', hrLow: 175, hrHigh: 190 },
    ],
  },
];

export const MATERIAL_PROFILES: ReadonlyArray<MaterialProfile> = [
  {
    id: 'swim-default',
    label: 'Material Natación',
    items: ['Pull', 'Tabla', 'Aletas', 'Manopla', 'Bañador'],
  },
  {
    id: 'swim-tech',
    label: 'Material Técnica',
    items: ['Snorkel', 'Tabla', 'Pull'],
  },
  {
    id: 'swim-race',
    label: 'Material Competición',
    items: ['Wetsuit', 'Gafas claras'],
  },
];

// ─── Bloques iniciales (réplica del Figma adjunto + mejoras) ────────
export const INITIAL_BLOCKS: ReadonlyArray<SessionBlock> = [
  {
    id: 'b-warmup',
    kind: 'warmup',
    label: '800m · Z1 · Pull/Tabla',
    nodes: [
      {
        id: 'wu-1',
        level: 1,
        kind: 'exercise',
        volume: '800m',
        zone: 'Z1',
        children: [
          {
            id: 'wu-1-pat',
            level: 2,
            kind: 'info',
            prefix: 'Patrón',
            text: '(200m Crol / 100m PiesCrol+Tab / 100m PB) ×2',
          },
        ],
      },
    ],
    expanded: true,
    selected: false,
    duration_min: 14,
    distance_m: 800,
    intensity: 'Z1',
  },
  {
    id: 'b-main-1',
    kind: 'mainset',
    label: '12×100m · Impares: Estilos / Pares: Crol',
    nodes: [
      {
        id: 'm1-1',
        level: 1,
        kind: 'exercise',
        multiplier: '12x',
        volume: '100m',
        children: [
          {
            id: 'm1-1-var',
            level: 2,
            kind: 'info',
            prefix: 'Variación',
            children: [
              {
                id: 'm1-1-var-a',
                level: 3,
                kind: 'exercise',
                text: '[1º-4º]',
                style: 'Estilos',
                zone: 'Z1',
                rest: { mode: 'd', value: "10''" },
              },
              {
                id: 'm1-1-var-b',
                level: 3,
                kind: 'exercise',
                text: '[5º-10º]',
                style: 'Crol',
                zone: 'Z2',
                rest: { mode: 'd', value: "20''" },
              },
              {
                id: 'm1-1-var-c',
                level: 3,
                kind: 'exercise',
                text: '[11º-12º]',
                style: 'Crol',
                zone: 'Z3',
                rest: { mode: 'd', value: "30''" },
              },
            ],
          },
        ],
      },
    ],
    expanded: true,
    selected: false,
    duration_min: 22,
    distance_m: 1200,
    intensity: 'Z2',
  },
  {
    id: 'b-main-2',
    kind: 'block',
    label: '3× Bloques · Crol · d./1′',
    nodes: [
      {
        id: 'm2-root',
        level: 1,
        kind: 'exercise',
        multiplier: '3x',
        rest: { mode: 'd', value: "1'" },
        children: [
          {
            id: 'm2-b1',
            level: 2,
            kind: 'info',
            prefix: 'Variación',
            text: '1º BLOQUE',
            children: [
              {
                id: 'm2-b1-1',
                level: 3,
                kind: 'exercise',
                multiplier: '4x',
                volume: '100m',
                style: 'Crol',
                zone: 'Z2',
                rest: { mode: 'd', value: "30''" },
                pace: "1'40/100",
              },
              {
                id: 'm2-b1-2',
                level: 3,
                kind: 'exercise',
                volume: '50m',
                zone: 'Z0',
              },
            ],
          },
          {
            id: 'm2-b2',
            level: 2,
            kind: 'info',
            prefix: 'Variación',
            text: '2º BLOQUE',
            children: [
              {
                id: 'm2-b2-1',
                level: 3,
                kind: 'exercise',
                multiplier: '4x',
                volume: '100m',
                style: 'Crol',
                zone: 'Z3',
                rest: { mode: 'd', value: "35''" },
                pace: "1'35/100",
              },
              {
                id: 'm2-b2-2',
                level: 3,
                kind: 'exercise',
                volume: '50m',
                zone: 'Z0',
              },
            ],
          },
          {
            id: 'm2-b3',
            level: 2,
            kind: 'info',
            prefix: 'Variación',
            text: '3º BLOQUE',
            children: [
              {
                id: 'm2-b3-1',
                level: 3,
                kind: 'exercise',
                multiplier: '4x',
                volume: '100m',
                style: 'Crol',
                zone: 'Z4',
                rest: { mode: 'd', value: "40''" },
                pace: "1'30/100",
              },
              {
                id: 'm2-b3-2',
                level: 3,
                kind: 'exercise',
                volume: '50m',
                zone: 'Z0',
              },
            ],
          },
        ],
      },
    ],
    expanded: true,
    selected: false,
    duration_min: 32,
    distance_m: 1650,
    intensity: 'Z3',
  },
  {
    id: 'b-cooldown',
    kind: 'cooldown',
    label: '200m · Z0 · Regenerativo',
    nodes: [
      {
        id: 'cd-1',
        level: 1,
        kind: 'exercise',
        volume: '200m',
        exerciseType: 'Suave',
        zone: 'Z0',
        children: [
          {
            id: 'cd-1-note',
            level: 2,
            kind: 'info',
            prefix: 'Nota',
            text: 'Respiración controlada · recuperación completa',
          },
        ],
      },
    ],
    expanded: false,
    selected: false,
    duration_min: 4,
    distance_m: 200,
    intensity: 'Z1',
  },
  {
    id: 'b-summary',
    kind: 'notes',
    label: 'Resumen sesión · 3.850m · 72 min',
    preview: {
      title: 'Distribución por zonas',
      subtitle: 'TSS estimado · 86',
      bars: [
        { label: 'Z1', value: 22, tone: 'training' },
        { label: 'Z2', value: 38, tone: 'primary' },
        { label: 'Z3', value: 28, tone: 'accent' },
        { label: 'Z4', value: 8, tone: 'warn' },
      ],
    },
    expanded: false,
    selected: false,
  },
];

export const INITIAL_CHAT: ReadonlyArray<ChatMessage> = [
  {
    id: 'm1',
    author: 'user',
    time: '09:12',
    text: "¿Puedes crear esta sesión de natación?\n• Calentamiento: 800m (200crol/100pies/100pull)\n• 12×100m\n  · Impares Estilos / Pares Crol\n  · 1-4 Z1 d./10″\n  · 5-10 Z2 d./20″\n  · 11-12 Z3 d./30″\n• 3× Bloques · descanso 1′\n  · 4×100m crol · d./30, 35, 40\n  · 1º a 1'40 / 2º a 1'35 / 3º a 1'30\n  · 50m suave\n• 200m vuelta a la calma",
  },
  {
    id: 'm2',
    author: 'siku',
    time: '09:12',
    text: 'Perfecto, dame un momento — la genero respetando tus zonas Z1-Z3 y materiales.',
  },
  {
    id: 'm3',
    author: 'user',
    time: '09:14',
    text: 'Quiero que añadas dos series más al último bloque.',
  },
  {
    id: 'm4',
    author: 'siku',
    time: '09:14',
    text: 'Hecho. He modificado el bloque principal de 12×100 → 14×100 manteniendo distribución por zonas. ¿Quieres que ajuste también las pausas?',
  },
];

export function emptyDraft(athleteId = 'marti', seasonId = 'tri-2024'): SessionDraft {
  return {
    // 'draft-1' no existe en features/planning/sessions/api/mocks/fixtures/sessions.json
    // → PATCH training-sessions/draft-1 devolvía 404 en el mock. Usa un id real del
    // fixture (sess-swim-001) para que el guardado (session-editor-header.tsx onSync →
    // useUpdateSessionMutation) funcione en modo mock hasta que el editor cargue el
    // draft por id de ruta real en lugar de este estado inicial fijo.
    id: 'sess-swim-001',
    athleteId,
    seasonId,
    date: '2026-05-02',
    time: '18:30',
    sportId: 'swimming',
    specificSportId: 'pool-25',
    intensityProfileId: 'swim-pace-pool',
    materialProfileId: 'swim-default',
    title: 'Sesión SIKU · Natación · Bloques Z3',
    blocks: [...INITIAL_BLOCKS],
    chat: [...INITIAL_CHAT],
    status: 'draft',
    dirty: false,
  };
}

// Sugerencias de prompts rápidos para iniciar conversación con SIKU.
export const SIKU_QUICK_PROMPTS: ReadonlyArray<string> = [
  'Genera una sesión de fondo Z2 de 60 minutos',
  'Añade un calentamiento progresivo de 15 min',
  'Convierte esta sesión en una de aguas abiertas',
  'Sustituye el bloque principal por 8×400m',
];
