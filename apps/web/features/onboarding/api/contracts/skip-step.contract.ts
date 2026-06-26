// API contract FE-FIRST — POST /onboarding/skip-step  (skip individual de un paso opcional)
//
// ENDURECIDO strict-by-default (fase Zods, CONTRACT_AUDIT_2026-06-03 §5/§7.2).
//
// ── Finding F2 (FE↔BE) ─────────────────────────────────────────────────────
//   El backend NO expone `POST /onboarding/skip-step` (revisado en
//   backend/src/apps/webApi/Endpoints/UserProfile/OnboardingEndpoints.cs: solo
//   existen progress, step/{step}, skip (total), complete, sport-questionnaire).
//   Por tanto este contrato es FE-FIRST / mock-only: hoy el skip individual se
//   resuelve client-side en el store (onboarding-store: skipStep) y este endpoint
//   solo vive contra MSW. Cuando el backend lo implemente, alinear el response al
//   DTO real. Ticket: TV-705.
//
// Shape strict (request + response) para que el mock sea spec ejecutable estable.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

import { OnboardingStepSchema } from './_shared';

export const OnboardingSkipStepRequestSchema = z
  .object({
    step: z.enum(['deportes', 'nivel', 'objetivos', 'preferencias']),
  })
  .strict();
export type OnboardingSkipStepRequest = z.infer<typeof OnboardingSkipStepRequestSchema>;

export const OnboardingSkipStepResponseSchema = z
  .object({
    skipped: z.literal(true),
    step: OnboardingStepSchema,
    next_step: OnboardingStepSchema.nullable(),
  })
  .strict();
export type OnboardingSkipStepResponse = z.infer<typeof OnboardingSkipStepResponseSchema>;

export async function skipOnboardingStep(
  body: OnboardingSkipStepRequest,
): Promise<OnboardingSkipStepResponse> {
  const parsed = OnboardingSkipStepRequestSchema.parse(body);
  try {
    const response = await apiClient.post('onboarding/skip-step', { json: parsed }).json();
    return OnboardingSkipStepResponseSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
