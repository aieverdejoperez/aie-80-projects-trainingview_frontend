// Coach (pro) onboarding wizard state — Zustand. Mirror del store atleta
// (onboarding-store.ts) pero para la rama R005 coach/profesional.
//
// Persiste a localStorage para retomar cross-tab/refresh. El backend real
// persiste vía PUT /onboarding/step/{step} (datos-profesionales / especializacion
// / servicios) + dominios aparte (KYC, invite); este store es la copia cliente
// del draft + el progreso por pasos del wizard.
//
// NOTE(Carles): coach onboarding step contract/mock — store del flujo R005.

import type {
  DatosProfesionalesStep,
  EspecializacionStep,
  ServiciosStep,
} from '@/features/onboarding/api/contracts';
import { safeMigrate } from '@/shared/persist/safe-persist';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const STORAGE_KEY = 'tv_pro_onboarding_v1';

// Pasos del wizard coach, en orden lineal. `welcome` es la intro (C001, pantalla
// propia ya existente); el resto son los 8 frames R005.C002-C009. `finish` es el
// destino tras invitar (no es una pantalla del wizard, es el cierre → home).
export const PRO_ONBOARDING_STEPS = [
  'welcome',
  'details',
  'expertise',
  'verify-identity',
  'verify-processing',
  'verified',
  'services',
  'session-tour',
  'invite-athlete',
] as const;
export type ProOnboardingStepId = (typeof PRO_ONBOARDING_STEPS)[number];

// Posición en la barra "PASO X DE 8" del Figma. welcome=1 … invite=8.
// La verificación KYC ocupa 2 posiciones: identity=4, processing+verified=5
// (C005 y C006 muestran ambas "PASO 5 DE 8"). services=6, tour=7, invite=8.
export const PRO_STEP_PROGRESS: Record<ProOnboardingStepId, number> = {
  welcome: 1,
  details: 2,
  expertise: 3,
  'verify-identity': 4,
  'verify-processing': 5,
  verified: 5,
  services: 6,
  'session-tour': 7,
  'invite-athlete': 8,
};

export const PRO_TOTAL_STEPS = 8;

interface ProOnboardingDraft {
  details: Partial<DatosProfesionalesStep> | null;
  expertise: Partial<EspecializacionStep> | null;
  services: Partial<ServiciosStep> | null;
}

interface ProOnboardingState {
  current_step: ProOnboardingStepId;
  highest_visited: ProOnboardingStepId;
  responses: ProOnboardingDraft;
  /** Wizard skip total — el coach abandona el onboarding y va a home. */
  skipped_wizard: boolean;
  /** Setter al enviar un paso con datos correctamente. */
  saveStep: <K extends keyof ProOnboardingDraft>(key: K, data: ProOnboardingDraft[K]) => void;
  /** Setter parcial (form draft on change). */
  patchStep: <K extends keyof ProOnboardingDraft>(
    key: K,
    partial: Partial<ProOnboardingDraft[K]>,
  ) => void;
  /** Marca current_step + actualiza highest_visited. */
  goTo: (step: ProOnboardingStepId) => void;
  /** Total skip wizard. */
  skipWizard: () => void;
  /** Reset — al completar el onboarding coach. */
  reset: () => void;
}

const initialResponses: ProOnboardingDraft = {
  details: null,
  expertise: null,
  services: null,
};

const STEP_INDEX: Record<ProOnboardingStepId, number> = PRO_ONBOARDING_STEPS.reduce(
  (acc, step, i) => {
    acc[step] = i;
    return acc;
  },
  {} as Record<ProOnboardingStepId, number>,
);

export const useProOnboardingStore = create<ProOnboardingState>()(
  persist(
    (set) => ({
      current_step: 'welcome',
      highest_visited: 'welcome',
      responses: initialResponses,
      skipped_wizard: false,

      saveStep: (key, data) => set((s) => ({ responses: { ...s.responses, [key]: data } })),

      patchStep: (key, partial) =>
        set((s) => ({
          responses: {
            ...s.responses,
            [key]: { ...(s.responses[key] ?? {}), ...partial },
          } as ProOnboardingDraft,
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

      skipWizard: () => set({ skipped_wizard: true }),

      reset: () =>
        set({
          current_step: 'welcome',
          highest_visited: 'welcome',
          responses: initialResponses,
          skipped_wizard: false,
        }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      version: 1,
      // Backup + fail-open ante versión desconocida o downgrade (sin pasos:
      // v1 es la única versión con shape conocido; NO subir sin migración).
      migrate: safeMigrate<Partial<ProOnboardingState>>({
        name: STORAGE_KEY,
        version: 1,
      }),
    },
  ),
);

/** Siguiente paso lineal o null si ya está en el último (invite-athlete). */
export function nextProStepOf(step: ProOnboardingStepId): ProOnboardingStepId | null {
  const idx = STEP_INDEX[step];
  return idx < PRO_ONBOARDING_STEPS.length - 1 ? (PRO_ONBOARDING_STEPS[idx + 1] ?? null) : null;
}

/** Paso anterior o null si ya está en el primero (welcome). */
export function prevProStepOf(step: ProOnboardingStepId): ProOnboardingStepId | null {
  const idx = STEP_INDEX[step];
  return idx > 0 ? (PRO_ONBOARDING_STEPS[idx - 1] ?? null) : null;
}
