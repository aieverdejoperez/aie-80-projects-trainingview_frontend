'use client';

// Hooks TanStack Query del feature Onboarding atleta (R004).
//
// Capa de consumo: envuelven las fns de los contracts (`api/contracts/`) en
// query + mutations. Mantienen los hooks PUROS — solo la network call + el
// state. Los side effects de la UI (navegación entre pasos, refetch del
// progreso, tracking analytics, mapping de errores) viven en el container que
// llame a estos hooks, vía las opciones `onSuccess` / `onError` / `onSettled`.
//
// Cobertura de contracts (todos tienen fn de llamada real, ninguno es
// schema-only):
//   · getOnboardingProgress  → useOnboardingProgressQuery  (query)
//   · saveOnboardingStep      → useSaveOnboardingStepMutation
//   · skipOnboarding (total)  → useSkipOnboardingMutation
//   · skipOnboardingStep      → useSkipOnboardingStepMutation  (FE-first / mock-only, TV-705)
//   · completeOnboarding      → useCompleteOnboardingMutation
//   · startIntegrationOAuth   → useStartIntegrationOAuthMutation  (FE-first / mock-only, TV-705)
//
// Nota: `complete-extras.contract.ts` es schema + default FE-first sin fn de
// red (lo consume `completeOnboarding` para componer su salida), por eso NO
// tiene hook propio.

import { type QueryClient, useMutation, useQuery } from '@tanstack/react-query';

import {
  type IntegrationOAuthStartRequest,
  type IntegrationOAuthStartResponse,
  type OnboardingCompleteResponse,
  type OnboardingSaveStepResponse,
  type OnboardingSkipResponse,
  type OnboardingSkipStepRequest,
  type OnboardingSkipStepResponse,
  type OnboardingStepPayload,
  completeOnboarding,
  getOnboardingProgress,
  saveOnboardingStep,
  skipOnboarding,
  skipOnboardingStep,
  startIntegrationOAuth,
} from '../contracts';

export const ONBOARDING_PROGRESS_QUERY_KEY = ['onboarding', 'progress'] as const;

// ─── QUERY ──────────────────────────────────────────────────────────────────

/**
 * GET /onboarding/progress — estado actual del wizard del usuario.
 * staleTime moderado (30s): el progreso cambia con cada paso guardado, así que
 * no conviene cachearlo demasiado, pero evitamos refetch en cada montaje rápido.
 */
export function useOnboardingProgressQuery() {
  return useQuery({
    queryKey: ONBOARDING_PROGRESS_QUERY_KEY,
    queryFn: getOnboardingProgress,
    staleTime: 30 * 1000,
  });
}

export async function prefetchOnboardingProgress(queryClient: QueryClient): Promise<void> {
  await queryClient.prefetchQuery({
    queryKey: ONBOARDING_PROGRESS_QUERY_KEY,
    queryFn: getOnboardingProgress,
    staleTime: 30 * 1000,
  });
}

// ─── MUTATIONS ────────────────────────────────────────────────────────────────

export interface UseSaveOnboardingStepMutationOptions {
  onSuccess?: (data: OnboardingSaveStepResponse, vars: OnboardingStepPayload) => void;
  onError?: (error: unknown) => void;
}

/** PUT /onboarding/step/{step} — persiste el payload del paso actual. */
export function useSaveOnboardingStepMutation(options: UseSaveOnboardingStepMutationOptions = {}) {
  return useMutation<OnboardingSaveStepResponse, unknown, OnboardingStepPayload>({
    mutationFn: (input) => saveOnboardingStep(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseSkipOnboardingMutationOptions {
  onSuccess?: (data: OnboardingSkipResponse) => void;
  onError?: (error: unknown) => void;
}

/** POST /onboarding/skip — salta el wizard completo (isSkipped=true). */
export function useSkipOnboardingMutation(options: UseSkipOnboardingMutationOptions = {}) {
  return useMutation<OnboardingSkipResponse, unknown, void>({
    mutationFn: () => skipOnboarding(),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseSkipOnboardingStepMutationOptions {
  onSuccess?: (data: OnboardingSkipStepResponse, vars: OnboardingSkipStepRequest) => void;
  onError?: (error: unknown) => void;
}

/**
 * POST /onboarding/skip-step — salta un paso opcional individual.
 * FE-first / mock-only: el backend aún no expone esta ruta (Finding F2, TV-705).
 */
export function useSkipOnboardingStepMutation(options: UseSkipOnboardingStepMutationOptions = {}) {
  return useMutation<OnboardingSkipStepResponse, unknown, OnboardingSkipStepRequest>({
    mutationFn: (input) => skipOnboardingStep(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseCompleteOnboardingMutationOptions {
  onSuccess?: (data: OnboardingCompleteResponse) => void;
  onError?: (error: unknown) => void;
}

/** POST /onboarding/complete — marca el wizard como completado. */
export function useCompleteOnboardingMutation(options: UseCompleteOnboardingMutationOptions = {}) {
  return useMutation<OnboardingCompleteResponse, unknown, void>({
    mutationFn: () => completeOnboarding(),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export interface UseStartIntegrationOAuthMutationOptions {
  onSuccess?: (data: IntegrationOAuthStartResponse, vars: IntegrationOAuthStartRequest) => void;
  onError?: (error: unknown) => void;
}

/**
 * POST /onboarding/integrations/oauth-start — inicia el flow OAuth de
 * Garmin / Strava / Apple Health y devuelve la URL de redirect del provider.
 * FE-first / mock-only: el backend aún no expone esta ruta (Finding F3, TV-705).
 */
export function useStartIntegrationOAuthMutation(
  options: UseStartIntegrationOAuthMutationOptions = {},
) {
  return useMutation<IntegrationOAuthStartResponse, unknown, IntegrationOAuthStartRequest>({
    mutationFn: (input) => startIntegrationOAuth(input),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
