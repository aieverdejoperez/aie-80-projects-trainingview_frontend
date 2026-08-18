// Onboarding wizard state — Zustand. Persiste a localStorage para retomar cross-tab/refresh
// (RN-01-044 retomable desde Configuración + UIUX §8 retoma cross-device).
// Backend real persistirá vía PUT /onboarding/step/{n}; este store es la copia cliente.

import type {
  DeportesStep,
  NivelStep,
  ObjetivosStep,
  OnboardingStep,
  PerfilStep,
  PreferenciasStep,
} from '@/features/onboarding/api/contracts';
import { safeMigrate } from '@/shared/persist/safe-persist';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const STORAGE_KEY = 'tv_onboarding_v1';

export const ONBOARDING_STEPS: ReadonlyArray<OnboardingStep> = [
  'bienvenida',
  'perfil',
  'deportes',
  'nivel',
  'objetivos',
  'preferencias',
];

export const STEP_INDEX: Record<OnboardingStep, number> = {
  bienvenida: 0,
  perfil: 1,
  deportes: 2,
  nivel: 3,
  objetivos: 4,
  preferencias: 5,
};

/** Pasos cuyo skip-step necesita confirmación destructiva (perfil = mandatory). */
export const MANDATORY_STEPS: ReadonlyArray<OnboardingStep> = ['perfil'];

interface OnboardingDraft {
  perfil: Partial<PerfilStep> | null;
  deportes: Partial<DeportesStep> | null;
  nivel: Partial<NivelStep> | null;
  objetivos: Partial<ObjetivosStep> | null;
  preferencias: Partial<PreferenciasStep> | null;
}

interface OnboardingState {
  current_step: OnboardingStep;
  highest_visited: OnboardingStep;
  responses: OnboardingDraft;
  /** Flags para steps que el user marcó skip individual (no los mandatorios). */
  skipped_steps: OnboardingStep[];
  /** Wizard skip total (RN-01-042) — bloquea entrada al wizard, muestra reminder card. */
  skipped_wizard: boolean;
  /** Setter al enviar paso correctamente. */
  saveStep: <K extends keyof OnboardingDraft>(key: K, data: OnboardingDraft[K]) => void;
  /** Setter parcial (form draft on change). */
  patchStep: <K extends keyof OnboardingDraft>(
    key: K,
    partial: Partial<OnboardingDraft[K]>,
  ) => void;
  /** Marca current_step + actualiza highest_visited. */
  goTo: (step: OnboardingStep) => void;
  /** Marca paso skipped (excluye perfil mandatory). */
  skipStep: (step: OnboardingStep) => void;
  /** Total skip wizard. */
  skipWizard: () => void;
  /** Reset — al completar onboarding. */
  reset: () => void;
}

const initialResponses: OnboardingDraft = {
  perfil: null,
  deportes: null,
  nivel: null,
  objetivos: null,
  preferencias: null,
};

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      current_step: 'bienvenida',
      highest_visited: 'bienvenida',
      responses: initialResponses,
      skipped_steps: [],
      skipped_wizard: false,

      saveStep: (key, data) =>
        set((s) => ({
          responses: { ...s.responses, [key]: data },
          skipped_steps: s.skipped_steps.filter((x) => x !== key),
        })),

      patchStep: (key, partial) =>
        set((s) => ({
          responses: {
            ...s.responses,
            [key]: { ...(s.responses[key] ?? {}), ...partial },
          } as OnboardingDraft,
        })),

      goTo: (step) =>
        set((s) => {
          const newIdx = STEP_INDEX[step];
          const highIdx = STEP_INDEX[s.highest_visited];
          return {
            current_step: step,
            highest_visited: newIdx > highIdx ? step : s.highest_visited,
          };
        }),

      skipStep: (step) =>
        set((s) => {
          if (MANDATORY_STEPS.includes(step)) return s;
          return {
            skipped_steps: s.skipped_steps.includes(step)
              ? s.skipped_steps
              : [...s.skipped_steps, step],
          };
        }),

      skipWizard: () => set({ skipped_wizard: true }),

      reset: () =>
        set({
          current_step: 'bienvenida',
          highest_visited: 'bienvenida',
          responses: initialResponses,
          skipped_steps: [],
          skipped_wizard: false,
        }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      version: 2,
      // Backup + fail-open. OJO: el store subió a v2 sin `migrate`, así que el
      // paso 1→2 original se perdió; los clientes v1 restantes pasan de descarte
      // silencioso a backup + defaults. No se intenta reconstruir esa migración.
      migrate: safeMigrate<Partial<OnboardingState>>({
        name: STORAGE_KEY,
        version: 2,
      }),
    },
  ),
);

/** Helper — devuelve el siguiente paso secuencial o null si ya está en preferencias. */
export function nextStepOf(step: OnboardingStep): OnboardingStep | null {
  const idx = STEP_INDEX[step];
  return idx < ONBOARDING_STEPS.length - 1 ? (ONBOARDING_STEPS[idx + 1] ?? null) : null;
}

/** Helper — devuelve el paso anterior o null si ya está en bienvenida. */
export function prevStepOf(step: OnboardingStep): OnboardingStep | null {
  const idx = STEP_INDEX[step];
  return idx > 0 ? (ONBOARDING_STEPS[idx - 1] ?? null) : null;
}
