// Esquemas y helpers compartidos del feature Onboarding atleta (R004).
//
// Enums alineados con dict_sports + user_sport_profiles (Capa 7-8 del backend).
// Migrado de `lib/api/contracts/onboarding.contract.ts` en TV-527.
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Los payloads de cada paso (request body) son `.strict()`: ningún campo extra
// se cuela hacia el backend. La "verdad del backend" del onboarding vive en los
// contratos de response (get-progress / save-step / skip-all / complete), todos
// alineados a `OnboardingProgressView` (ver cabecera de cada archivo).

import { z } from 'zod';

// ─── ENUMS ──────────────────────────────────────────────────────────
export const SportSlugSchema = z.enum([
  'swimming',
  'cycling',
  'running',
  'strength',
  'triathlon',
  'trail',
  'kayak',
  'hiking',
]);
export type SportSlug = z.infer<typeof SportSlugSchema>;

export const ExperienceLevelSchema = z.enum(['beginner', 'intermediate', 'advanced', 'elite']);
export type ExperienceLevel = z.infer<typeof ExperienceLevelSchema>;

export const SessionDurationSchema = z.enum(['30', '45', '60', '90', '120', '150', '180+']);
export type SessionDuration = z.infer<typeof SessionDurationSchema>;

export const TrainingGoalSchema = z.enum([
  'performance',
  'weight_loss',
  'strength_gain',
  'competition_prep',
  'maintenance',
  'injury_recovery',
  'fun',
]);
export type TrainingGoal = z.infer<typeof TrainingGoalSchema>;

export const OnboardingStepSchema = z.enum([
  'bienvenida',
  'perfil',
  'deportes',
  'nivel',
  'objetivos',
  'preferencias',
]);
export type OnboardingStep = z.infer<typeof OnboardingStepSchema>;

// ─── HELPER ─────────────────────────────────────────────────────────
const ONBOARDING_STEP_ORDER: OnboardingStep[] = [
  'bienvenida',
  'perfil',
  'deportes',
  'nivel',
  'objetivos',
  'preferencias',
];

export function stepToNumber(step?: OnboardingStep | number | null): number {
  if (typeof step === 'number') return step;
  if (!step) return 1;
  const index = ONBOARDING_STEP_ORDER.indexOf(step);
  return index >= 0 ? index + 1 : 1;
}

// ─── STEP PAYLOADS ─────────────────────────────────────────────────
// Schemas para los payloads de cada paso del wizard. Guardados como
// `responses` JSONB en `user_onboarding_progress`.

// Step 2 — Perfil (mandatory). Requiere first_name + last_name + birthdate + gender.
export const PerfilStepSchema = z
  .object({
    first_name: z.string().trim().min(2, 'min_2').max(80, 'max_80'),
    last_name: z.string().trim().min(2, 'min_2').max(80, 'max_80'),
    birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'invalid_date'),
    gender: z.enum(['male', 'female', 'prefer_not_say']),
    country: z.string().trim().min(2).max(2),
    bio: z.string().trim().max(280).optional().nullable(),
    phone: z.string().trim().max(24).optional().nullable(),
    avatar_url: z.string().url().optional().nullable(),
  })
  .strict();
export type PerfilStep = z.infer<typeof PerfilStepSchema>;

// Step 3 — Deportes (optional). Al menos 1 deporte recomendado; primary auto al primero.
export const DeportesStepSchema = z
  .object({
    sports: z.array(SportSlugSchema).max(8),
    primary_sport: SportSlugSchema.nullable(),
  })
  .strict();
export type DeportesStep = z.infer<typeof DeportesStepSchema>;

// Step 4 — Nivel (optional). Por deporte (manual o auto-calibración IA).
export const SportLevelEntrySchema = z
  .object({
    sport: SportSlugSchema,
    level: ExperienceLevelSchema,
    experience_years: z.number().int().min(0).max(60).optional(),
    // Si el user usó auto-calibración IA, persistimos el resultado del quiz.
    ai_calibrated: z.boolean().default(false),
  })
  .strict();
export const NivelStepSchema = z
  .object({
    entries: z.array(SportLevelEntrySchema),
  })
  .strict();
export type NivelStep = z.infer<typeof NivelStepSchema>;

// Step 5 — Objetivos (optional). Multi-goal + opcionalmente target event.
export const TargetEventSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    sport: SportSlugSchema,
    distance_km: z.number().positive().optional(),
  })
  .strict();
export const ObjetivosStepSchema = z
  .object({
    goals: z.array(TrainingGoalSchema).max(7),
    target_event: TargetEventSchema.nullable(),
  })
  .strict();
export type ObjetivosStep = z.infer<typeof ObjetivosStepSchema>;

// Step 6 — Preferencias (optional). Frecuencia + disponibilidad + integraciones + salud.
export const WeeklySlotSchema = z
  .object({
    // 0 = Lunes ... 6 = Domingo (ISO-like). 0..23 hora del día.
    day: z.number().int().min(0).max(6),
    hour: z.number().int().min(0).max(23),
  })
  .strict();
export const PreferenciasStepSchema = z
  .object({
    weekly_sessions: z.number().int().min(1).max(7),
    session_duration: SessionDurationSchema,
    availability: z.array(WeeklySlotSchema).max(168),
    // Integraciones — el OAuth real se dispara aparte; aquí solo persistimos intención.
    integrations: z
      .object({
        garmin: z.boolean().default(false),
        strava: z.boolean().default(false),
        apple_health: z.boolean().default(false),
      })
      .strict(),
    // Salud opcional — minimal MVP, puede ampliarse a multiselect lesiones/condiciones.
    health: z
      .object({
        consent_given: z.boolean().default(false),
        injuries: z.array(z.string().trim().max(40)).max(20).optional(),
        conditions: z.array(z.string().trim().max(40)).max(20).optional(),
      })
      .strict()
      .optional(),
    // SIKU tono — opcional en MVP.
    siku_tone: z.enum(['friendly', 'pro', 'strict']).optional(),
  })
  .strict();
export type PreferenciasStep = z.infer<typeof PreferenciasStepSchema>;

// ─── RESPONSE: OnboardingProgressView (la VERDAD del backend) ──────────────
// GET /onboarding/progress · PUT /onboarding/step/{n} · POST /onboarding/skip ·
// POST /onboarding/complete devuelven TODOS el mismo DTO `OnboardingProgressView`:
//   backend/src/Modules/UserProfile/Application/Onboarding/**/OnboardingProgressView.cs
//     record OnboardingProgressView(
//       string OnboardingType, int CurrentStep, int TotalSteps,
//       bool IsCompleted, bool IsSkipped, JsonObject Responses)
// camelCase (el host .NET serializa camelCase por defecto), todos REQUERIDOS.
// `responses` es el JSONB libre que persiste el wizard → z.record(unknown).
export const OnboardingProgressViewSchema = z
  .object({
    onboardingType: z.string().min(1),
    currentStep: z.number().int(),
    totalSteps: z.number().int(),
    isCompleted: z.boolean(),
    isSkipped: z.boolean(),
    responses: z.record(z.string(), z.unknown()),
  })
  .strict();
export type OnboardingProgressView = z.infer<typeof OnboardingProgressViewSchema>;

// Union tagged por step para PUT /onboarding/step/{n}.
export const OnboardingStepPayloadSchema = z.discriminatedUnion('step', [
  z.object({ step: z.literal('perfil'), data: PerfilStepSchema }),
  z.object({ step: z.literal('deportes'), data: DeportesStepSchema }),
  z.object({ step: z.literal('nivel'), data: NivelStepSchema }),
  z.object({ step: z.literal('objetivos'), data: ObjetivosStepSchema }),
  z.object({ step: z.literal('preferencias'), data: PreferenciasStepSchema }),
]);
export type OnboardingStepPayload = z.infer<typeof OnboardingStepPayloadSchema>;
