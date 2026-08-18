// SIKU Session Editor — fixtures + catálogos in-memory.
// Cuando el backend esté listo, esto se sustituye por respuestas tipadas del contrato.

import type { AthleteOption, SeasonOption } from './calendar-types';
import type {
  ChatMessage,
  IntensityZoneProfile,
  MaterialProfile,
  SessionBlock,
  SessionDraft,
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
// Deportes y modalidades NO viven aquí: son dato de referencia y se leen del
// catálogo (`@/shared/sports-catalog`), nunca se replican en código —
// ADR handbook 2026-07-006. Las listas que había aquí (`SPORT_OPTIONS`,
// `SPECIFIC_SPORT_OPTIONS`) inventaban deportes que el producto no reconoce
// ("Movilidad", "Triatlón" como modalidad brick) y colgaban trail de running
// cuando en el catálogo es deporte de primer nivel.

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
/**
 * La sesión de ejemplo, calcada del mensaje que SIKU responde en `INITIAL_CHAT`.
 *
 * Estaba desincronizada con él y por eso la pantalla no se entendía:
 *
 *  · El calentamiento metía todo el patrón en UNA cadena —"(200m Crol / 100m
 *    PiesCrol+Tab / 100m PB) ×2"— dentro de un nodo de texto. Eso no es una estructura:
 *    es un párrafo dentro de una tabla. Ahora son un grupo que repite 2× y tres series
 *    dentro, que es exactamente lo que dice el chat y lo que el árbol sabe pintar.
 *  · Los tres bloques llevaban zonas Z2/Z3/Z4 que NADIE ha escrito. El chat da descansos
 *    (30/35/40) y ritmos (1'40/1'35/1'30), no zonas. Un dato inventado en una sesión de
 *    natación es un entrenamiento distinto del que pidió el entrenador.
 *  · La vuelta a la calma decía "Z1 · Suave" y el chat sólo dice "200m".
 *  · La regla de estilo del bloque principal ("Impares Estilos / Pares Crol") es una
 *    línea propia en el chat y aquí se había repartido a mano entre los tres rangos,
 *    contradiciéndola: 5º-10º no puede ser todo Crol si los impares son Estilos.
 *
 * Regla de este fichero, ahora explícita: aquí no se añade nada que el chat no diga. Si
 * falta un dato, falta — y la pantalla ya sabe enseñar un hueco vacío.
 */
export const INITIAL_BLOCKS: ReadonlyArray<SessionBlock> = [
  {
    id: 'b-warmup',
    kind: 'warmup',
    label: 'Calentamiento · 800m',
    nodes: [
      {
        id: 'wu-1',
        level: 1,
        kind: 'exercise',
        volume: '800m',
        children: [
          {
            id: 'wu-1-r',
            level: 2,
            kind: 'exercise',
            multiplier: '2x',
            children: [
              {
                id: 'wu-1-a',
                level: 3,
                kind: 'exercise',
                volume: '200m',
                style: 'Crol',
              },
              {
                id: 'wu-1-b',
                level: 3,
                kind: 'exercise',
                volume: '100m',
                style: 'Pies',
              },
              {
                id: 'wu-1-c',
                level: 3,
                kind: 'exercise',
                volume: '100m',
                style: 'Pull',
              },
            ],
          },
        ],
      },
    ],
    expanded: true,
    selected: false,
    duration_min: 14,
    distance_m: 800,
  },
  {
    id: 'b-main-1',
    kind: 'mainset',
    label: '12×100m',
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
                id: 'm1-1-estilo',
                level: 3,
                kind: 'exercise',
                text: 'Impares Estilos / Pares Crol',
              },
              {
                id: 'm1-1-var-a',
                level: 3,
                kind: 'exercise',
                text: '1º-4º',
                zone: 'Z1',
                rest: { mode: 'd', value: "10''" },
              },
              {
                id: 'm1-1-var-b',
                level: 3,
                kind: 'exercise',
                text: '5º-10º',
                zone: 'Z2',
                rest: { mode: 'd', value: "20''" },
              },
              {
                id: 'm1-1-var-c',
                level: 3,
                kind: 'exercise',
                text: '11º-12º',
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
  },
  {
    id: 'b-main-2',
    kind: 'block',
    label: '3× Bloques · d./1′',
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
            // `info Variación` NO es cosmético: le dice a `computeTotalMeters` que estos tres
            // hijos ENUMERAN las 3 repeticiones del `3x`, así que se suman y no se
            // multiplican otra vez. Con `exercise` el total salía 4.050 m en vez de 1.350.
            kind: 'info',
            prefix: 'Variación',
            children: [
              {
                id: 'm2-b1-1',
                level: 3,
                kind: 'exercise',
                multiplier: '4x',
                volume: '100m',
                style: 'Crol',
                rest: { mode: 'd', value: "30''" },
                pace: "1'40/100",
              },
              {
                id: 'm2-b1-2',
                level: 3,
                kind: 'exercise',
                volume: '50m',
                exerciseType: 'Suave',
              },
            ],
          },
          {
            id: 'm2-b2',
            level: 2,
            // `info Variación` NO es cosmético: le dice a `computeTotalMeters` que estos tres
            // hijos ENUMERAN las 3 repeticiones del `3x`, así que se suman y no se
            // multiplican otra vez. Con `exercise` el total salía 4.050 m en vez de 1.350.
            kind: 'info',
            prefix: 'Variación',
            children: [
              {
                id: 'm2-b2-1',
                level: 3,
                kind: 'exercise',
                multiplier: '4x',
                volume: '100m',
                style: 'Crol',
                rest: { mode: 'd', value: "35''" },
                pace: "1'35/100",
              },
              {
                id: 'm2-b2-2',
                level: 3,
                kind: 'exercise',
                volume: '50m',
                exerciseType: 'Suave',
              },
            ],
          },
          {
            id: 'm2-b3',
            level: 2,
            // `info Variación` NO es cosmético: le dice a `computeTotalMeters` que estos tres
            // hijos ENUMERAN las 3 repeticiones del `3x`, así que se suman y no se
            // multiplican otra vez. Con `exercise` el total salía 4.050 m en vez de 1.350.
            kind: 'info',
            prefix: 'Variación',
            children: [
              {
                id: 'm2-b3-1',
                level: 3,
                kind: 'exercise',
                multiplier: '4x',
                volume: '100m',
                style: 'Crol',
                rest: { mode: 'd', value: "40''" },
                pace: "1'30/100",
              },
              {
                id: 'm2-b3-2',
                level: 3,
                kind: 'exercise',
                volume: '50m',
                exerciseType: 'Suave',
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
  },
  {
    id: 'b-cooldown',
    kind: 'cooldown',
    label: 'Vuelta a la calma · 200m',
    nodes: [
      {
        id: 'cd-1',
        level: 1,
        kind: 'exercise',
        volume: '200m',
      },
    ],
    expanded: false,
    selected: false,
    duration_min: 4,
    distance_m: 200,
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
    // SIN id: el editor no tiene sesión hasta que POST training-sessions devuelve el
    // recurso (201) y el store se hidrata con él. Cablear aquí un id de fixture
    // hacía que el PATCH del header resolviera contra el mock y nunca contra una
    // sesión real. Con id vacío, useSessionQuery queda deshabilitado y el guardado
    // no se ofrece hasta que hay sesión.
    id: '',
    athleteId,
    seasonId,
    date: '2026-05-02',
    time: '18:30',
    // `swimming` es el `code` de natación en el catálogo real, así que la barra lo
    // resuelve. La modalidad arranca VACÍA a propósito: 'pool-25' era vocabulario
    // inventado que ya no existe en el catálogo y se habría enviado al backend como
    // texto opaco fantasma. La elige el usuario sobre las modalidades reales.
    sportId: 'swimming',
    specificSportId: undefined,
    intensityProfileId: 'swim-pace-pool',
    materialProfileId: 'swim-default',
    title: 'Sesión SIKU · Natación · Bloques Z3',
    blocks: [...INITIAL_BLOCKS],
    chat: [...INITIAL_CHAT],
    status: 'planned',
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

