// Esquemas compartidos del feature R012 SIKU.
//
// Se importan desde varios contracts del feature (generate, refine, save).
// Migrados de `lib/api/contracts/r012-siku.contract.ts` como parte de
// TV-527 (vertical slicing api/ del refactor TV-526).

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

export const BlockKindSchema = z.enum(['warmup', 'mainset', 'block', 'cooldown', 'rest', 'notes']);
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
