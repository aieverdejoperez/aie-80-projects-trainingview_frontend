// API contract — POST /onboarding/skip  (skip total — wizard completo)
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
//
// ── Verdad del backend (read-only review) ──────────────────────────────────
//   POST /api/v1/onboarding/skip  → OnboardingProgressView  (RequireAuthorization)
//     backend/src/apps/webApi/Endpoints/UserProfile/OnboardingEndpoints.cs (MapPost "/skip")
//     backend/src/Modules/UserProfile/Application/Onboarding/SkipOnboarding/OnboardingProgressView.cs
//   Devuelve el MISMO `OnboardingProgressView` (con isSkipped=true), no un shape
//   propio { skipped, reminder_card_expires_at }.
//
// ── Finding F1 (FE↔BE) ─────────────────────────────────────────────────────
//   `reminder_card_expires_at` (RN-01-043: reminder card 7 días) NO existe en el
//   backend → era invención del mock. Eliminado del response. El consumidor
//   (skip-modal) solo dispara el skip y navega; no lee ningún campo del response.
//   Si el producto necesita la fecha de caducidad, debe añadirla el backend (TV-705).

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import { type OnboardingProgressView, OnboardingProgressViewSchema } from './_shared';

export const OnboardingSkipResponseSchema = OnboardingProgressViewSchema;
export type OnboardingSkipResponse = OnboardingProgressView;

export async function skipOnboarding(): Promise<OnboardingSkipResponse> {
  try {
    const response = await apiClient.post('onboarding/skip').json();
    return OnboardingSkipResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
