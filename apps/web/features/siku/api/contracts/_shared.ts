// Esquemas compartidos del feature SIKU.
//
// Se importan desde varios contracts del feature (generate, refine, save).
// Migrados de `lib/api/contracts/r012-siku.contract.ts` como parte de
// TV-527 (vertical slicing api/ del refactor TV-526).
//
// ── ENDURECIDO strict-by-default (CONTRACT_AUDIT §5/§6, patrón profile.contract.ts) ──
//   FRONTEND-FIRST (IA SIKU): el backend (AppApi) NO expone /api/siku/* ni /api/sessions/save.
//   El contrato Zod + mock SON la spec ejecutable que el backend debe cumplir (TV-705/TV-699).
//   Por eso strict-match: todos los objetos `.strict()` (campo extra → falla ruidoso),
//   required reales, `id` no vacío.
//
//   CASING: snake_case (athlete_id, sport_id, duration_min, distance_m…). Es el casing
//   ÚNICO y consistente de TODO el feature SIKU (request + response + draft). No se migra a
//   camelCase: (a) la regla dura es "casing único" y SIKU ya lo cumple; (b) ningún consumidor
//   externo enlaza al casing de estos tipos (solo se usan dentro del feature). El tipo del
//   editor local (`lib/data/session-editor-types.ts`) es independiente (camelCase) y NO se
//   deriva de estos schemas. Forzar camelCase aquí rompería la spec sin ganancia. Ver pie.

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
export const SeriesStepSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1).max(160),
    meta: z.string().max(80).optional(),
  })
  .strict();

export const BlockSubGroupSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1).max(60),
    steps: z.array(SeriesStepSchema).max(10),
  })
  .strict();

export const SessionBlockSchema = z
  .object({
    id: z.string().min(1),
    kind: BlockKindSchema,
    label: z.string().min(1).max(200),
    detail: z.string().max(400).optional(),
    steps: z.array(SeriesStepSchema).max(20).optional(),
    groups: z.array(BlockSubGroupSchema).max(8).optional(),
    duration_min: z.number().int().min(0).max(720).optional(),
    distance_m: z.number().int().min(0).max(200_000).optional(),
    intensity: IntensityZoneSchema.optional(),
  })
  .strict();
export type SessionBlock = z.infer<typeof SessionBlockSchema>;

// ─── DRAFT ──────────────────────────────────────────────────────────
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');
const hhmm = z.string().regex(/^[0-2]\d:[0-5]\d$/, 'HH:MM');

export const SessionDraftSchema = z
  .object({
    id: z.string().min(1),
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
  })
  .strict();
export type SessionDraft = z.infer<typeof SessionDraftSchema>;

// ── Findings (endurecimiento strict, 2026-06-05) ───────────────────────────────
//  S1 · FRONTEND-FIRST: backend NO expone /api/siku/generate · /api/siku/refine ·
//       /api/sessions/save. Estos schemas + sus mocks son la spec ejecutable (TV-705).
//  S2 · Todos los objetos pasan a `.strict()`: campo inesperado de la respuesta IA o del
//       draft → falla ruidoso. `id` exige no-vacío (antes z.string() admitía '').
//  S3 · Casing snake_case mantenido (único y consistente en todo el feature). Decisión
//       documentada en cabecera. Los `.optional()` restantes son shape genuino del modelo
//       de bloques (un warmup puede no llevar steps ni distance, etc.).
