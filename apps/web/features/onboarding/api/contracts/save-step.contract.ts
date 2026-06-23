// API contract — PUT /onboarding/step/{step}
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Persiste el payload del paso actual del wizard.
//
// ── Verdad del backend (read-only review) ──────────────────────────────────
//   PUT /api/v1/onboarding/step/{step}  → OnboardingProgressView  (RequireAuthorization)
//     backend/src/apps/webApi/Endpoints/UserProfile/OnboardingEndpoints.cs (MapPut "/step/{step}")
//     backend/src/Modules/UserProfile/Application/Onboarding/SaveOnboardingStep/OnboardingProgressView.cs
//   El backend resuelve {step} (bienvenida=1 … preferencias=6) y devuelve el MISMO
//   `OnboardingProgressView` que /progress: onboardingType, currentStep, totalSteps,
//   isCompleted, isSkipped, responses (camelCase, todos requeridos).
//   El body se envía como `{ data }` del paso (responses JSONB del wizard).
//
// ── Finding F1 (FE↔BE) ─────────────────────────────────────────────────────
//   El shape legacy { saved, step, next_step, awarded_badges } NO existe en el
//   backend real (los badges son una idea de producto sin endpoint). Eliminado.
//   La navegación al siguiente paso la deriva el cliente del store local
//   (onboarding-store: nextStepOf), no del response. Ver TV-705.

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import {
  type OnboardingProgressView,
  OnboardingProgressViewSchema,
  type OnboardingStepPayload,
  OnboardingStepPayloadSchema,
} from './_shared';

export const OnboardingSaveStepResponseSchema = OnboardingProgressViewSchema;
export type OnboardingSaveStepResponse = OnboardingProgressView;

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
