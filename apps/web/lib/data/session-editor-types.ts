// SIKU Session Editor — types & enums.
// Modelo de sesión deportiva editable + chat IA.
// Doctrina API-ready: cuando exista backend, los mocks se sustituyen sin tocar UI.

// El estado de la sesión PRESCRIPTIVA es el enum canónico del glosario
// (draft | assigned | confirmed | completed | skipped), no el de calendar-types
// (planned/missed/live), que describe la EJECUCIÓN de una actividad y es otro dominio.
import type { SessionStatus } from '@/features/planning/sessions/api/contracts/sessions.contract';
import type { ValidationIssue } from '@tv/notation';
import type { ActivityType, IntensityZone } from './calendar-types';

// ─────────────────────────────────────────────────────────────
// CATÁLOGOS DE PERFIL
// ─────────────────────────────────────────────────────────────

export type SportId = ActivityType;

export interface SportProfileOption {
  id: string;
  label: string;
  group?: string;
}

export interface IntensityZoneProfile {
  id: string;
  label: string;
  zones: ReadonlyArray<{
    zone: IntensityZone;
    label: string;
    paceLow?: string;
    paceHigh?: string;
    hrLow?: number;
    hrHigh?: number;
  }>;
}

export interface MaterialProfile {
  id: string;
  label: string;
  items: ReadonlyArray<string>;
}

// ─────────────────────────────────────────────────────────────
// BLOQUES DE LA SESIÓN
// ─────────────────────────────────────────────────────────────

export type BlockKind = 'warmup' | 'mainset' | 'block' | 'cooldown' | 'rest' | 'notes';

export interface SeriesStep {
  id: string;
  label: string;
  /** Texto secundario en gris ("d./30''", "5 reps"). */
  meta?: string;
}

export interface BlockSubGroup {
  id: string;
  label: string;
  steps: ReadonlyArray<SeriesStep>;
}

// ─────────────────────────────────────────────────────────────
// V6 EXERCISE TREE — modelo fiel al PROMPT_ENTRENAMIENTOS V6
// (jerarquía 5 niveles · símbolos •◦▪-› · campos en orden estándar)
// ─────────────────────────────────────────────────────────────

/** Nivel jerárquico V6 (1=•, 2=◦, 3=▪, 4=-, 5=›). */
export type V6Level = 1 | 2 | 3 | 4 | 5;

/** Tipo de línea: ejercicio (chips de campos) vs info (Variación/Patrón/Nota/Bucle). */
export type V6NodeKind = 'exercise' | 'info';

/** Prefijo informativo del V6 (sólo para info-lines). */
export type V6InfoPrefix = 'Variación' | 'Patrón' | 'Patrón progresivo' | 'Nota' | 'Bucle continuo';

/** Tipo de descanso V6: d./ (pasivo) vs c./ (ciclo total). */
export type V6RestMode = 'd' | 'c';

/** Tipo semántico del ejercicio (no es default — sólo si el coach lo indica). */
export type V6ExerciseType = 'Tec' | 'Suave' | 'Prog' | 'Sprint';

/**
 * Una línea de la sesión renderizable como árbol V6.
 *
 * Modelo:
 * - Una línea de tipo `exercise` lleva los chips ordenados:
 *   [Multiplicador] [Volumen] | [Estilo] | [Tipo] | [Zona] | [Material] | [Descanso] | [Ritmo]
 * - Una línea de tipo `info` lleva un prefijo (`Variación:`, `Patrón:`, etc.) + texto/rango.
 * - `children` permite anidar sub-líneas hasta nivel 5.
 */
export interface V6ExerciseNode {
  id: string;
  level: V6Level;
  kind: V6NodeKind;
  // Campos tipo exercise (V6 §4 · orden vinculante)
  multiplier?: string; // "8x", "3x", "2x"
  volume?: string; // "100m", "30''", "45'"
  style?: string; // "Crol", "Esp+PB", "PiesCrol+Tab", "Estilos"
  exerciseType?: V6ExerciseType; // Tec / Suave / Prog / Sprint
  zone?: string; // "Z1" .. "Z5", "Z2-Z4", "Z1a", "Z3b"
  material?: ReadonlyArray<string>; // ['PB','Pal'] · ['Tab','Alet']
  rest?: { mode: V6RestMode; value: string }; // d./30'' · c./1'30''
  pace?: string; // "1:35/100"
  // Campos tipo info
  prefix?: V6InfoPrefix;
  text?: string; // contenido del info ("(2 Crol / 2 Esp / ...)", "[1º-4º | Z2 | Crol]")
  notation?: string; // línea de texto original en notación v3.2
  composition?: { volumeRaw: string; exercise: string }[]; // array de tramos de composición
  // Hijos (cualquier nivel hasta 5)
  children?: ReadonlyArray<V6ExerciseNode>;
}

export interface SessionBlock {
  id: string;
  kind: BlockKind;
  /** Cabecera larga: "800m | Z1a | Material: Pull / Tabla". */
  label: string;
  /** [DEPRECATED · usar `nodes`] Texto ampliable inferior. */
  detail?: string;
  /** [DEPRECATED · usar `nodes`] Steps tipo lista con bullets. */
  steps?: ReadonlyArray<SeriesStep>;
  /** [DEPRECATED · usar `nodes`] Sub-bloques en grid. */
  groups?: ReadonlyArray<BlockSubGroup>;
  /**
   * Árbol V6 fiel al prompt SIKU. Cuando está presente sustituye al renderer
   * legacy (detail/steps/groups). Cada nodo se renderiza con su símbolo
   * jerárquico (•◦▪-›) y chips por campo.
   */
  nodes?: ReadonlyArray<V6ExerciseNode>;
  duration_min?: number;
  distance_m?: number;
  intensity?: IntensityZone;
  expanded: boolean;
  selected: boolean;
}

/**
 * Shape of a block as SIKU generates/refines it: same as `SessionBlock` but without
 * the UI-only `expanded`/`selected` flags, which the LLM has no reason to set. The
 * store fills them with defaults when merging (see `applyGeneratedBlocks`).
 */
export type GeneratedSessionBlock = Omit<SessionBlock, 'expanded' | 'selected'> &
  Partial<Pick<SessionBlock, 'expanded' | 'selected'>>;

// ─────────────────────────────────────────────────────────────
// CHAT SIKU
// ─────────────────────────────────────────────────────────────

export type ChatAuthor = 'user' | 'siku';
export type ChatStatus = 'sent' | 'thinking' | 'error';

export interface ChatMessage {
  id: string;
  author: ChatAuthor;
  /** Soporta multi-línea (\n) y bullets (• …). */
  text: string;
  time: string;
  status?: ChatStatus;
  attachments?: ReadonlyArray<{ id: string; name: string; size?: string }>;
}

// ─────────────────────────────────────────────────────────────
// SESSION DRAFT (estado completo)
// ─────────────────────────────────────────────────────────────

export interface SessionDraft {
  id: string;
  athleteId: string;
  seasonId: string;
  date: string;
  time: string;
  sportId: SportId;
  specificSportId?: string;
  intensityProfileId?: string;
  materialProfileId?: string;
  title?: string;
  blocks: SessionBlock[];
  rawText?: string;
  validationIssues?: ValidationIssue[];
  chat: ChatMessage[];
  status: SessionStatus;
  /** Marca de cambios sin guardar (cloud icon highlight). */
  dirty: boolean;
}

export type EditorTab =
  | 'summary'
  | 'siku'
  | 'training'
  | 'social'
  | 'tracks'
  | 'chart'
  | 'performance'
  | 'material';

export interface EditorTabDef {
  id: EditorTab;
  label: string;
}
