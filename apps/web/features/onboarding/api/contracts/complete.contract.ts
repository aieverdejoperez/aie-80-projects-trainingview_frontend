// API contract — POST /onboarding/complete
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Marca el wizard como completado.
//
// ── Verdad del backend (read-only review) ──────────────────────────────────
//   POST /api/v1/onboarding/complete  → OnboardingProgressView  (RequireAuthorization)
//     backend/src/apps/webApi/Endpoints/UserProfile/OnboardingEndpoints.cs (MapPost "/complete")
//     backend/src/Modules/UserProfile/Application/Onboarding/CompleteOnboarding/OnboardingProgressView.cs
//   Devuelve el MISMO `OnboardingProgressView` (onboardingType, currentStep,
//   totalSteps, isCompleted, isSkipped, responses — camelCase, todos requeridos).
//
// ── Finding F1 (FE↔BE) ─────────────────────────────────────────────────────
//   El shape legacy { completed, awarded_badges, redirect_to } NO existe en el
//   backend real. `awarded_badges` (gamificación) y `redirect_to` (destino tras
//   completar) son FE-first → `complete-extras.contract.ts` con su default. El UI
//   (step-preferencias) consume `result.redirect_to`: el tipo de salida se mantiene
//   estable componiendo progress (backend) + extras (FE-first). Ver TV-705.

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import { type OnboardingProgressView, OnboardingProgressViewSchema } from './_shared';
import {
  type OnboardingCompleteExtras,
  defaultOnboardingCompleteExtras,
} from './complete-extras.contract';

/**
 * Salida RICA que consume el UI: progreso real del backend + extras FE-first.
 * `completed` se deriva de `isCompleted`; `redirect_to` y `awarded_badges` vienen
 * de los extras hasta que el backend los devuelva (TV-705). Shape estable.
 */
export interface OnboardingCompleteResponse {
  completed: boolean;
  awarded_badges: OnboardingCompleteExtras['awarded_badges'];
  redirect_to: string;
  progress: OnboardingProgressView;
}

export function composeOnboardingComplete(
  progress: OnboardingProgressView,
  extras: OnboardingCompleteExtras = defaultOnboardingCompleteExtras,
): OnboardingCompleteResponse {
  return {
    completed: progress.isCompleted,
    awarded_badges: extras.awarded_badges,
    redirect_to: extras.redirect_to,
    progress,
  };
}

export async function completeOnboarding(): Promise<OnboardingCompleteResponse> {
  try {
    const response = await apiClient.post('onboarding/complete').json();
    return composeOnboardingComplete(OnboardingProgressViewSchema.parse(response));
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
