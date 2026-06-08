// Esquemas compartidos del feature planning — Periodización (Macro/Meso/Micro).
//
// Enums + modelo jerárquico (Planning → Macrocycle → Mesocycle → Microcycle →
// Day → Session). Migrados de `lib/api/contracts/r013.contract.ts` en TV-527.
//
// ENDURECIDO strict-by-default (patrón profile.contract.ts, CONTRACT_AUDIT §5/§6 D3).
// FRONTEND-FIRST (TV-699): AppApi NO expone hoy planning-detalle (solo activities/*).
// El mock/fixture (planning-detail.json) ES la spec; los schemas hacen strict-match a él.
// Casing snake_case (histórico R013, fijado en el fixture y consumido por planning-store);
// se mantiene consistente en todo el árbol — un solo casing por contrato.
// `.strict()` se aplica aquí y se propaga a planning-list (`.pick`) / planning-create /
// planning-detail (`.omit`), que reusan estos schemas sin duplicar.

import { z } from 'zod';

// ─── ENUMS canónicos del feature planning ──────────────────────────────
// Nota: este `SportSchema` es local al feature planning y NO coincide con el
// de SIKU. Cada feature define sus enums según su dominio.

// 8 deportes canónicos R013 (alineado con --color-sport-*)
export const SportSchema = z.enum([
  'triathlon',
  'running',
  'cycling',
  'swimming',
  'strength',
  'trail',
  'yoga',
  'climbing',
]);
export type Sport = z.infer<typeof SportSchema>;

// Tipos de mesociclo canónicos en periodización deportiva (Bompa / Issurin)
export const MesoTypeSchema = z.enum([
  'preparation_general',
  'preparation_specific',
  'pre_competition',
  'competition',
  'transition',
  'recovery',
]);
export type MesoType = z.infer<typeof MesoTypeSchema>;

// Carga / orientación de microciclo
export const MicroFocusSchema = z.enum([
  'volume',
  'intensity',
  'recovery',
  'capacity',
  'base',
  'taper',
]);
export type MicroFocus = z.infer<typeof MicroFocusSchema>;

export const PlanningModeSchema = z.enum(['competitions', 'training_only']);
export type PlanningMode = z.infer<typeof PlanningModeSchema>;

// ─── MODELO jerárquico ────────────────────────────────────────────
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

export const SessionSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(80),
    type: z.string().min(1).max(40),
    duration_min: z.number().int().min(0).max(600),
    intensity: z.enum(['low', 'moderate', 'high', 'maximal']).default('moderate'),
    description: z.string().max(500).default(''),
  })
  .strict();
export type Session = z.infer<typeof SessionSchema>;

export const DaySchema = z
  .object({
    id: z.string(),
    date: isoDate,
    name: z.string().max(40).default(''),
    notes: z.string().max(300).default(''),
    sessions: z.array(SessionSchema).default([]),
  })
  .strict();
export type Day = z.infer<typeof DaySchema>;

export const MicrocycleSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(60),
    focus: MicroFocusSchema,
    notes: z.string().max(300).default(''),
    start_date: isoDate,
    end_date: isoDate,
    days: z.array(DaySchema).default([]),
  })
  .strict();
export type Microcycle = z.infer<typeof MicrocycleSchema>;

export const MesocycleSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(60),
    type: MesoTypeSchema,
    start_date: isoDate,
    end_date: isoDate,
    objectives: z.array(z.string().max(120)).default([]),
    microcycles: z.array(MicrocycleSchema).default([]),
  })
  .strict();
export type Mesocycle = z.infer<typeof MesocycleSchema>;

export const MacrocycleSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(80),
    start_date: isoDate,
    end_date: isoDate,
    objectives: z.string().max(500).default(''),
    type: z.string().max(40).default('annual'),
    mesocycles: z.array(MesocycleSchema).default([]),
  })
  .strict();
export type Macrocycle = z.infer<typeof MacrocycleSchema>;

export const PlanningSchema = z
  .object({
    id: z.string(),
    name: z.string().min(1).max(120),
    sport: SportSchema,
    mode: PlanningModeSchema.default('competitions'),
    start_date: isoDate,
    end_date: isoDate,
    macrocycles: z.array(MacrocycleSchema).default([]),
    updated_at: z.string().datetime().optional(),
  })
  .strict();
export type Planning = z.infer<typeof PlanningSchema>;
