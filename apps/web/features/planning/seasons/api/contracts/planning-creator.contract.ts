import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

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

export const PlanningModeSchema = z.enum(['competitions', 'training_only']);
export type PlanningMode = z.infer<typeof PlanningModeSchema>;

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

export const MicrocycleCreatorSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(60),
  focus: MicroFocusSchema,
  notes: z.string().max(300).default(''),
  start_date: isoDate,
  end_date: isoDate,
  days: z.array(DaySchema).default([]),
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
});
export type MesocycleCreator = z.infer<typeof MesocycleCreatorSchema>;

export const MacrocycleCreatorSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(80),
  start_date: isoDate,
  end_date: isoDate,
  // Alineado con MacrocycleSchema (_shared.ts): lista de objetivos de entrenamiento.
  objectives: z.array(z.string().max(120)).default([]),
  type: z.string().max(40).default('annual'),
  mesocycles: z.array(MesocycleCreatorSchema).default([]),
});
export type MacrocycleCreator = z.infer<typeof MacrocycleCreatorSchema>;

export const PlanningCreatorSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(120),
  sport: SportSchema,
  mode: PlanningModeSchema.default('competitions'),
  start_date: isoDate,
  end_date: isoDate,
  macrocycles: z.array(MacrocycleCreatorSchema).default([]),
  updated_at: z.string().datetime().optional(),
});
export type PlanningCreator = z.infer<typeof PlanningCreatorSchema>;
