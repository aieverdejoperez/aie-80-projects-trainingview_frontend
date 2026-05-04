// API contract: R013 Periodización (Macro/Meso/Micro) — pieza creador de plannings anuales.
// Doctrina API-ready: ningún componente embebe mocks. Funciones tipadas + MSW + fixtures.
// Modelo jerárquico: Macrociclo → Mesociclos → Microciclos → Días → Sesiones.
//
// Traceability:
//   PAGE-R013-Seasons · CMP-R013-MACRO-Timeline · CMP-R013-MESO-Editor · CMP-R013-MICRO-Editor
//   API-GET-planning-list · API-POST-planning-create · API-PATCH-planning-update

import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// ENUMS canónicos TV
// ═══════════════════════════════════════════════════════════════════════════

// 8 deportes canónicos TV (alineado con --color-sport-*)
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

// ═══════════════════════════════════════════════════════════════════════════
// MODELO jerárquico
// ═══════════════════════════════════════════════════════════════════════════

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

export const SessionSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(80),
  type: z.string().min(1).max(40),
  duration_min: z.number().int().min(0).max(600),
  intensity: z.enum(['low', 'moderate', 'high', 'maximal']).default('moderate'),
  description: z.string().max(500).default(''),
});
export type Session = z.infer<typeof SessionSchema>;

export const DaySchema = z.object({
  id: z.string(),
  date: isoDate,
  name: z.string().max(40).default(''),
  notes: z.string().max(300).default(''),
  sessions: z.array(SessionSchema).default([]),
});
export type Day = z.infer<typeof DaySchema>;

export const MicrocycleSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(60),
  focus: MicroFocusSchema,
  notes: z.string().max(300).default(''),
  start_date: isoDate,
  end_date: isoDate,
  days: z.array(DaySchema).default([]),
});
export type Microcycle = z.infer<typeof MicrocycleSchema>;

export const MesocycleSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(60),
  type: MesoTypeSchema,
  start_date: isoDate,
  end_date: isoDate,
  objectives: z.array(z.string().max(120)).default([]),
  microcycles: z.array(MicrocycleSchema).default([]),
});
export type Mesocycle = z.infer<typeof MesocycleSchema>;

export const MacrocycleSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(80),
  start_date: isoDate,
  end_date: isoDate,
  objectives: z.string().max(500).default(''),
  type: z.string().max(40).default('annual'),
  mesocycles: z.array(MesocycleSchema).default([]),
});
export type Macrocycle = z.infer<typeof MacrocycleSchema>;

export const PlanningSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(120),
  sport: SportSchema,
  mode: PlanningModeSchema.default('competitions'),
  start_date: isoDate,
  end_date: isoDate,
  macrocycles: z.array(MacrocycleSchema).default([]),
  updated_at: z.string().datetime().optional(),
});
export type Planning = z.infer<typeof PlanningSchema>;

// ═══════════════════════════════════════════════════════════════════════════
// API operations (placeholders — MSW handlers TODO en Fase 4)
// ═══════════════════════════════════════════════════════════════════════════

export const PlanningListResponseSchema = z.object({
  plannings: z.array(
    PlanningSchema.pick({ id: true, name: true, sport: true, start_date: true, end_date: true }),
  ),
});
export type PlanningListResponse = z.infer<typeof PlanningListResponseSchema>;

export const PlanningCreateRequestSchema = PlanningSchema.omit({
  id: true,
  updated_at: true,
  macrocycles: true,
});
export type PlanningCreateRequest = z.infer<typeof PlanningCreateRequestSchema>;
