// API contract: R012 SIKU Session Editor — generador de sesiones individualizadas via IA.
// Doctrina API-ready: ningún componente embebe mocks; todo pasa por estos contratos +
// MSW handlers. Cuando exista backend, sólo cambia base URL (NEXT_PUBLIC_MOCK_API=false).
//
// Traceability:
//   PAGE-R012.C001-session-editor · CMP-R012.C001-EDITOR-Pane · CMP-R012.C001-CHAT-Panel
//   API-POST-siku-generate · API-POST-siku-refine · API-POST-sessions-save

import { z } from 'zod';

// ─── ENUMS ──────────────────────────────────────────────────────────
export const SportSchema = z.enum([
  'swimming',
  'cycling',
  'running',
  'strength',
  'brick',
  'mobility',
  'physio',
  'recovery',
  'nutrition',
  'rest',
]);
export type Sport = z.infer<typeof SportSchema>;

export const IntensityZoneSchema = z.enum(['Z1', 'Z2', 'Z3', 'Z4', 'Z5']);
export type IntensityZone = z.infer<typeof IntensityZoneSchema>;

export const BlockKindSchema = z.enum([
  'warmup',
  'mainset',
  'block',
  'cooldown',
  'rest',
  'notes',
]);
export type BlockKind = z.infer<typeof BlockKindSchema>;

// ─── BLOCK MODEL ────────────────────────────────────────────────────
export const SeriesStepSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(160),
  meta: z.string().max(80).optional(),
});

export const BlockSubGroupSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(60),
  steps: z.array(SeriesStepSchema).max(10),
});

export const SessionBlockSchema = z.object({
  id: z.string(),
  kind: BlockKindSchema,
  label: z.string().min(1).max(200),
  detail: z.string().max(400).optional(),
  steps: z.array(SeriesStepSchema).max(20).optional(),
  groups: z.array(BlockSubGroupSchema).max(8).optional(),
  duration_min: z.number().int().min(0).max(720).optional(),
  distance_m: z.number().int().min(0).max(200_000).optional(),
  intensity: IntensityZoneSchema.optional(),
});
export type SessionBlock = z.infer<typeof SessionBlockSchema>;

// ─── DRAFT ──────────────────────────────────────────────────────────
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');
const hhmm = z.string().regex(/^[0-2]\d:[0-5]\d$/, 'HH:MM');

export const SessionDraftSchema = z.object({
  id: z.string(),
  athlete_id: z.string().min(1),
  season_id: z.string().min(1),
  date: isoDate,
  time: hhmm,
  sport_id: SportSchema,
  specific_sport_id: z.string().optional(),
  intensity_profile_id: z.string().optional(),
  material_profile_id: z.string().optional(),
  title: z.string().max(120).optional(),
  blocks: z.array(SessionBlockSchema).min(0).max(40),
});
export type SessionDraft = z.infer<typeof SessionDraftSchema>;

// ─── SIKU GENERATE / REFINE ─────────────────────────────────────────
export const SikuGenerateRequestSchema = z.object({
  athlete_id: z.string().min(1),
  sport_id: SportSchema,
  specific_sport_id: z.string().optional(),
  prompt: z.string().min(3).max(2000),
  intensity_profile_id: z.string().optional(),
  material_profile_id: z.string().optional(),
});
export type SikuGenerateRequest = z.infer<typeof SikuGenerateRequestSchema>;

export const SikuGenerateResponseSchema = z.object({
  reply: z.string(),
  blocks: z.array(SessionBlockSchema),
  total_distance_m: z.number().int().min(0),
  total_duration_min: z.number().int().min(0),
  warning: z.string().optional(),
});
export type SikuGenerateResponse = z.infer<typeof SikuGenerateResponseSchema>;

export const SikuRefineRequestSchema = z.object({
  draft_id: z.string(),
  prompt: z.string().min(3).max(2000),
  current_blocks: z.array(SessionBlockSchema),
});
export type SikuRefineRequest = z.infer<typeof SikuRefineRequestSchema>;

export const SikuRefineResponseSchema = SikuGenerateResponseSchema;
export type SikuRefineResponse = z.infer<typeof SikuRefineResponseSchema>;

// ─── SAVE ───────────────────────────────────────────────────────────
export const SaveSessionRequestSchema = SessionDraftSchema;
export const SaveSessionResponseSchema = z.object({
  ok: z.literal(true),
  session_id: z.string(),
});
export type SaveSessionRequest = z.infer<typeof SaveSessionRequestSchema>;
export type SaveSessionResponse = z.infer<typeof SaveSessionResponseSchema>;
