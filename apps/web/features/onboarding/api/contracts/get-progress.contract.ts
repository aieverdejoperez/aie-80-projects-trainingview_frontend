// API contract — GET /onboarding/progress
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
// Devuelve el estado actual del wizard del usuario.
//
// ── Verdad del backend (read-only review) ──────────────────────────────────
//   GET /api/v1/onboarding/progress  → OnboardingProgressView  (RequireAuthorization)
//     backend/src/apps/webApi/Endpoints/UserProfile/OnboardingEndpoints.cs (MapGet "/progress")
//     backend/src/Modules/UserProfile/Application/Onboarding/GetOnboardingProgress/OnboardingProgressView.cs
//   Campos REALES (camelCase, todos requeridos): onboardingType, currentStep,
//   totalSteps, isCompleted, isSkipped, responses (JSONB libre).
//
// Antes este contrato aceptaba una variante legacy snake_case (`current_step`,
// `is_completed`, ...) vía union + `.passthrough()` + transform. El backend real
// NUNCA emite ese shape → eliminado. El contrato Zod ES la spec ejecutable: si el
// backend omite o renombra un campo, el parse falla ruidoso (no silencioso).

import { apiClient } from "@/lib/api/client";

import {
	type OnboardingProgressView,
	OnboardingProgressViewSchema,
} from "./_shared";

export const OnboardingProgressResponseSchema = OnboardingProgressViewSchema;
export type OnboardingProgressResponse = OnboardingProgressView;

export async function getOnboardingProgress(): Promise<OnboardingProgressResponse> {
	const response = await apiClient.get("onboarding/progress").json();
	return OnboardingProgressResponseSchema.parse(response);
}
