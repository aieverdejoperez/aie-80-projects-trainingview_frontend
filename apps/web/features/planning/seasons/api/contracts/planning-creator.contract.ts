import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

export const MesoTypeSchema = z.enum([
  'preparation_general',
  'preparation_specific',
  'pre_competition',
  'competition',
  'transition',
  'recovery',
]);
export type MesoType = z.infer<typeof MesoTypeSchema>;

export const MicroFocusSchema = z.enum([
  'volume',
  'intensity',
  'recovery',
  'capacity',
  'base',
  'taper',
]);
export type MicroFocus = z.infer<typeof MicroFocusSchema>;

export const SessionSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(80),
  type: z.string().min(1).max(40),
  duration_min: z.number().int().min(0).max(600),
  intensity: z.enum(['low', 'moderate', 'high', 'maximal']).default('moderate'),
  description: z.string().max(500).default(''),
  category: z.enum(['sport', 'nutrition', 'physio', 'psychology', 'recovery']).optional(),
  sport_discipline_id: z.string().optional(),
  distance_km: z.number().min(0).optional(),
  zones: z
    .array(
      z.object({
        zone: z.enum(['Z1', 'Z2', 'Z3', 'Z4', 'Z5']),
        minutes: z.number().int().min(0).max(600).optional(),
        distance_km: z.number().min(0).optional(),
      }),
    )
    .optional(),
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

export const MicrocycleCreatorSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(60),
  focus: MicroFocusSchema,
  notes: z.string().max(300).default(''),
  start_date: isoDate,
  end_date: isoDate,
  days: z.array(DaySchema).default([]),
  target_neuromuscular_load: z.number().int().min(0).optional(),
  target_cardiovascular_load: z.number().int().min(0).optional(),
  target_metabolic_load: z.number().int().min(0).optional(),
  sessions_count: z.number().int().min(0).optional(),
  total_minutes: z.number().int().min(0).optional(),
  zone_minutes: z
    .object({
      Z1: z.number().min(0),
      Z2: z.number().min(0),
      Z3: z.number().min(0),
      Z4: z.number().min(0),
      Z5: z.number().min(0),
    })
    .optional(),
});
export type MicrocycleCreator = z.infer<typeof MicrocycleCreatorSchema>;

export const MesocycleCreatorSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(60),
  type: MesoTypeSchema,
  start_date: isoDate,
  end_date: isoDate,
  objectives: z.array(z.string().max(120)).default([]),
  microcycles: z.array(MicrocycleCreatorSchema).default([]),
  focus_label: z.string().max(40).optional(),
  target_neuromuscular_pct: z.number().min(0).max(100).optional(),
  target_cardiovascular_pct: z.number().min(0).max(100).optional(),
  target_metabolic_pct: z.number().min(0).max(100).optional(),
});
export type MesocycleCreator = z.infer<typeof MesocycleCreatorSchema>;

export const MacrocycleCreatorSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(80),
  start_date: isoDate,
  end_date: isoDate,
  // Alineado con MacrocycleSchema (_shared.ts): lista de objetivos de entrenamiento.
  objectives: z.array(z.string().max(120)).default([]),
  mesocycles: z.array(MesocycleCreatorSchema).default([]),
  color: z.string().max(40).optional(),
  objective_id: z.string().optional(),
});
export type MacrocycleCreator = z.infer<typeof MacrocycleCreatorSchema>;

export const PlanningCreatorSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(120),
  start_date: isoDate,
  end_date: isoDate,
  macrocycles: z.array(MacrocycleCreatorSchema).default([]),
  updated_at: z.string().datetime().optional(),
});
export type PlanningCreator = z.infer<typeof PlanningCreatorSchema>;
