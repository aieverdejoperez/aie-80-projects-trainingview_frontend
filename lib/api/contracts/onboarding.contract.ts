// API contract: Onboarding Atleta R004 — wizard 6 pasos.
// Doctrine (Audio 1): components DO NOT embed mocks. Each step calls these typed functions;
// MSW intercepts at network level and resolves against typed JSON fixtures.
//
// Cobertura: GET /onboarding/progress · PUT /onboarding/step/{n} · POST /onboarding/skip ·
// POST /onboarding/skip-step · POST /onboarding/complete · POST /onboarding/integrations/oauth-start.
//
// RN-01-041..050 (PRD §1.3) · UIUX §8.1-8.6 · 41 frames R004.C001-C121.

import { z } from 'zod';
import { apiClient } from '../client';
import { normalizeApiError } from '../api-error';

// ═══════════════════════════════════════════════════════════════════════════
// Shared enums — alineados con dict_sports y user_sport_profiles (Capa 7-8)
// ═══════════════════════════════════════════════════════════════════════════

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

const ONBOARDING_STEP_ORDER: OnboardingStep[] = [
  'bienvenida',
  'perfil',
  'deportes',
  'nivel',
  'objetivos',
  'preferencias',
];

function stepToNumber(step?: OnboardingStep | number | null): number {
  if (typeof step === 'number') return step;
  if (!step) return 1;
  const index = ONBOARDING_STEP_ORDER.indexOf(step);
  return index >= 0 ? index + 1 : 1;
}

// ═══════════════════════════════════════════════════════════════════════════
// Step payloads — guardados como `responses` JSONB en user_onboarding_progress
// ═══════════════════════════════════════════════════════════════════════════

// Step 2 — Perfil (mandatory). RN: requiere first_name + last_name + birthdate + gender.
export const PerfilStepSchema = z.object({
  first_name: z.string().trim().min(2, 'min_2').max(80, 'max_80'),
  last_name: z.string().trim().min(2, 'min_2').max(80, 'max_80'),
  birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'invalid_date'),
  gender: z.enum(['male', 'female', 'prefer_not_say']),
  country: z.string().trim().min(2).max(2),
  bio: z.string().trim().max(280).optional().nullable(),
  phone: z.string().trim().max(24).optional().nullable(),
  avatar_url: z.string().url().optional().nullable(),
});
export type PerfilStep = z.infer<typeof PerfilStepSchema>;

// Step 3 — Deportes (optional). At least 1 sport recommended; primary auto-asignado al primero.
export const DeportesStepSchema = z.object({
  sports: z.array(SportSlugSchema).max(8),
  primary_sport: SportSlugSchema.nullable(),
});
export type DeportesStep = z.infer<typeof DeportesStepSchema>;

// Step 4 — Nivel (optional). Por deporte (manual o auto-calibración IA).
export const SportLevelEntrySchema = z.object({
  sport: SportSlugSchema,
  level: ExperienceLevelSchema,
  experience_years: z.number().int().min(0).max(60).optional(),
  // Si el user usó auto-calibración IA, persistimos el resultado del quiz.
  ai_calibrated: z.boolean().default(false),
});
export const NivelStepSchema = z.object({
  entries: z.array(SportLevelEntrySchema),
});
export type NivelStep = z.infer<typeof NivelStepSchema>;

// Step 5 — Objetivos (optional). Multi-goal + opcionalmente target event.
export const TargetEventSchema = z.object({
  name: z.string().trim().min(2).max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sport: SportSlugSchema,
  distance_km: z.number().positive().optional(),
});
export const ObjetivosStepSchema = z.object({
  goals: z.array(TrainingGoalSchema).max(7),
  target_event: TargetEventSchema.nullable(),
});
export type ObjetivosStep = z.infer<typeof ObjetivosStepSchema>;

// Step 6 — Preferencias (optional). Frecuencia + disponibilidad horarios + integraciones.
export const WeeklySlotSchema = z.object({
  // 0 = Lunes ... 6 = Domingo (ISO-like). 0..23 hora del día.
  day: z.number().int().min(0).max(6),
  hour: z.number().int().min(0).max(23),
});
export const PreferenciasStepSchema = z.object({
  weekly_sessions: z.number().int().min(1).max(7),
  session_duration: SessionDurationSchema,
  availability: z.array(WeeklySlotSchema).max(168),
  // Integraciones — el OAuth real se dispara aparte; aquí solo persistimos intención.
  integrations: z.object({
    garmin: z.boolean().default(false),
    strava: z.boolean().default(false),
    apple_health: z.boolean().default(false),
  }),
  // Salud opcional — minimal MVP, puede ampliarse a multiselect lesiones/condiciones.
  health: z
    .object({
      consent_given: z.boolean().default(false),
      injuries: z.array(z.string().trim().max(40)).max(20).optional(),
      conditions: z.array(z.string().trim().max(40)).max(20).optional(),
    })
    .optional(),
  // SIKU tono — opcional en MVP.
  siku_tone: z.enum(['friendly', 'pro', 'strict']).optional(),
});
export type PreferenciasStep = z.infer<typeof PreferenciasStepSchema>;

// Union tagged por step para PUT /onboarding/step/{n}.
export const OnboardingStepPayloadSchema = z.discriminatedUnion('step', [
  z.object({ step: z.literal('perfil'), data: PerfilStepSchema }),
  z.object({ step: z.literal('deportes'), data: DeportesStepSchema }),
  z.object({ step: z.literal('nivel'), data: NivelStepSchema }),
  z.object({ step: z.literal('objetivos'), data: ObjetivosStepSchema }),
  z.object({ step: z.literal('preferencias'), data: PreferenciasStepSchema }),
]);
export type OnboardingStepPayload = z.infer<typeof OnboardingStepPayloadSchema>;

// ═══════════════════════════════════════════════════════════════════════════
// API-GET-onboarding-progress
// ═══════════════════════════════════════════════════════════════════════════

const OnboardingProgressBackendSchema = z.object({
  onboardingType: z.string(),
  currentStep: z.number().int(),
  totalSteps: z.number().int(),
  isCompleted: z.boolean(),
  isSkipped: z.boolean(),
  responses: z.record(z.string(), z.unknown()),
});

const OnboardingProgressLegacySchema = z
  .object({
    onboarding_type: z.string().optional(),
    current_step: z.union([OnboardingStepSchema, z.number().int()]).optional(),
    total_steps: z.number().int().optional(),
    is_completed: z.boolean().optional(),
    is_skipped: z.boolean().optional(),
    skipped_at: z.string().datetime().nullable().optional(),
    completed_at: z.string().datetime().nullable().optional(),
    responses: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const OnboardingProgressResponseSchema = z
  .union([OnboardingProgressBackendSchema, OnboardingProgressLegacySchema])
  .transform((response) => ({
    onboardingType: 'onboardingType' in response ? response.onboardingType : response.onboarding_type ?? 'athlete',
    currentStep: 'currentStep' in response ? response.currentStep : stepToNumber(response.current_step),
    totalSteps: 'totalSteps' in response ? response.totalSteps : response.total_steps ?? 6,
    isCompleted: 'isCompleted' in response ? response.isCompleted : response.is_completed ?? false,
    isSkipped: 'isSkipped' in response ? response.isSkipped : response.is_skipped ?? false,
    responses: 'responses' in response ? response.responses : {},
  }));
export type OnboardingProgressResponse = z.infer<typeof OnboardingProgressResponseSchema>;

export async function getOnboardingProgress(): Promise<OnboardingProgressResponse> {
  const response = await apiClient.get('onboarding/progress').json();
  return OnboardingProgressResponseSchema.parse(response);
}

// ═══════════════════════════════════════════════════════════════════════════
// API-PUT-onboarding-step
// ═══════════════════════════════════════════════════════════════════════════

const OnboardingSaveStepBackendSchema = z.object({
  onboardingType: z.string(),
  currentStep: z.number().int(),
  totalSteps: z.number().int(),
  isCompleted: z.boolean(),
  isSkipped: z.boolean(),
  responses: z.record(z.string(), z.unknown()),
});

const OnboardingSaveStepLegacySchema = z
  .object({
    saved: z.literal(true).optional(),
    step: OnboardingStepSchema.optional(),
    next_step: OnboardingStepSchema.nullable().optional(),
    awarded_badges: z
      .array(
        z.object({
          code: z.enum(['welcome', 'profile_complete', 'ready_to_train']),
          points: z.number().int().positive(),
        }),
      )
      .optional(),
  })
  .passthrough();

export const OnboardingSaveStepResponseSchema = z
  .union([OnboardingSaveStepBackendSchema, OnboardingSaveStepLegacySchema])
  .transform((response) => ({
    onboardingType: 'onboardingType' in response ? response.onboardingType : 'athlete',
    currentStep: 'currentStep' in response ? response.currentStep : stepToNumber(response.step),
    totalSteps: 'totalSteps' in response ? response.totalSteps : 6,
    isCompleted: 'isCompleted' in response ? response.isCompleted : false,
    isSkipped: 'isSkipped' in response ? response.isSkipped : false,
    responses: 'responses' in response ? response.responses : {},
  }));
export type OnboardingSaveStepResponse = z.infer<typeof OnboardingSaveStepResponseSchema>;

export async function saveOnboardingStep(
  payload: OnboardingStepPayload,
): Promise<OnboardingSaveStepResponse> {
  const parsed = OnboardingStepPayloadSchema.parse(payload);
  try {
    const response = await apiClient
      .put(`onboarding/step/${parsed.step}`, { json: parsed.data })
      .json();
    return OnboardingSaveStepResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-onboarding-skip (skip total — wizard completo)
// ═══════════════════════════════════════════════════════════════════════════

export const OnboardingSkipResponseSchema = z.object({
  skipped: z.literal(true),
  reminder_card_expires_at: z.string().datetime(),
});
export type OnboardingSkipResponse = z.infer<typeof OnboardingSkipResponseSchema>;

export async function skipOnboarding(): Promise<OnboardingSkipResponse> {
  try {
    const response = await apiClient.post('onboarding/skip').json();
    return OnboardingSkipResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-onboarding-skip-step (skip individual paso opcional · NO permitido en perfil)
// ═══════════════════════════════════════════════════════════════════════════

export const OnboardingSkipStepRequestSchema = z.object({
  step: z.enum(['deportes', 'nivel', 'objetivos', 'preferencias']),
});
export type OnboardingSkipStepRequest = z.infer<typeof OnboardingSkipStepRequestSchema>;

export const OnboardingSkipStepResponseSchema = z.object({
  skipped: z.literal(true),
  step: OnboardingStepSchema,
  next_step: OnboardingStepSchema.nullable(),
});
export type OnboardingSkipStepResponse = z.infer<typeof OnboardingSkipStepResponseSchema>;

export async function skipOnboardingStep(
  body: OnboardingSkipStepRequest,
): Promise<OnboardingSkipStepResponse> {
  const parsed = OnboardingSkipStepRequestSchema.parse(body);
  try {
    const response = await apiClient
      .post('onboarding/skip-step', { json: parsed })
      .json();
    return OnboardingSkipStepResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-onboarding-complete
// ═══════════════════════════════════════════════════════════════════════════

const OnboardingCompleteBackendSchema = z.object({
  onboardingType: z.string(),
  currentStep: z.number().int(),
  totalSteps: z.number().int(),
  isCompleted: z.boolean(),
  isSkipped: z.boolean(),
  responses: z.record(z.string(), z.unknown()),
});

const OnboardingCompleteLegacySchema = z
  .object({
    completed: z.literal(true),
    awarded_badges: z
      .array(
        z.object({
          code: z.enum(['welcome', 'profile_complete', 'ready_to_train']),
          points: z.number().int().positive(),
        }),
      )
      .optional(),
    redirect_to: z.string().min(1).optional(),
  })
  .passthrough();

export const OnboardingCompleteResponseSchema = z
  .union([OnboardingCompleteBackendSchema, OnboardingCompleteLegacySchema])
  .transform((response) => ({
    completed: 'completed' in response ? response.completed : response.isCompleted,
    awarded_badges: 'awarded_badges' in response ? response.awarded_badges ?? [] : [],
    redirect_to: 'redirect_to' in response ? response.redirect_to ?? '/inicio' : '/inicio',
  }));
export type OnboardingCompleteResponse = z.infer<typeof OnboardingCompleteResponseSchema>;

export async function completeOnboarding(): Promise<OnboardingCompleteResponse> {
  try {
    const response = await apiClient.post('onboarding/complete').json();
    return OnboardingCompleteResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// API-POST-onboarding-integration-oauth-start (Garmin / Strava / Apple Health)
// Devuelve URL de redirect del provider; cliente abre popup o redirige.
// ═══════════════════════════════════════════════════════════════════════════

export const IntegrationProviderSchema = z.enum(['garmin', 'strava', 'apple_health']);
export type IntegrationProvider = z.infer<typeof IntegrationProviderSchema>;

export const IntegrationOAuthStartRequestSchema = z.object({
  provider: IntegrationProviderSchema,
  return_to: z.string().min(1),
});
export type IntegrationOAuthStartRequest = z.infer<typeof IntegrationOAuthStartRequestSchema>;

export const IntegrationOAuthStartResponseSchema = z.object({
  redirect_url: z.string().min(1),
  state: z.string().min(8),
});
export type IntegrationOAuthStartResponse = z.infer<typeof IntegrationOAuthStartResponseSchema>;

export async function startIntegrationOAuth(
  body: IntegrationOAuthStartRequest,
): Promise<IntegrationOAuthStartResponse> {
  const parsed = IntegrationOAuthStartRequestSchema.parse(body);
  try {
    const response = await apiClient
      .post('onboarding/integrations/oauth-start', { json: parsed })
      .json();
    return IntegrationOAuthStartResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
