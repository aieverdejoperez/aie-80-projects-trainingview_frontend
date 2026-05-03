// R012 SIKU Session Editor — types & enums.
// Modelo de sesión deportiva editable + chat IA.
// Doctrina API-ready: cuando exista backend, los mocks se sustituyen sin tocar UI.

import type { ActivityType, IntensityZone, SessionStatus } from './calendar-types';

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

export type BlockKind =
  | 'warmup'
  | 'mainset'
  | 'block'
  | 'cooldown'
  | 'rest'
  | 'notes';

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

export interface SessionBlock {
  id: string;
  kind: BlockKind;
  /** Cabecera larga: "800m | Z1a | Material: Pull / Tabla". */
  label: string;
  /** Texto ampliable inferior (cuando expanded). */
  detail?: string;
  /** Steps tipo lista con bullets ("→ (1º-4º) | Z1 | d./10''"). */
  steps?: ReadonlyArray<SeriesStep>;
  /** Sub-bloques en grid (3× Bloques: Bloque 1 / 2 / 3). */
  groups?: ReadonlyArray<BlockSubGroup>;
  /** Render inline de imagen/preview embebido (visualización gráfica). */
  preview?: {
    title: string;
    subtitle?: string;
    bars?: ReadonlyArray<{ label: string; value: number; tone?: 'primary' | 'accent' | 'warn' | 'training' }>;
  };
  duration_min?: number;
  distance_m?: number;
  intensity?: IntensityZone;
  expanded: boolean;
  selected: boolean;
}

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
  chat: ChatMessage[];
  status: SessionStatus | 'draft';
  /** Marca de cambios sin guardar (cloud icon highlight). */
  dirty: boolean;
}

export type EditorTab = 'training' | 'activity' | 'exercises' | 'tracks' | 'report';

export interface EditorTabDef {
  id: EditorTab;
  label: string;
}
