// step-objetivos-view-props.ts — CONTRATO de la pantalla Objetivos (frame R004.C040).
// SSoT de la costura view↔container (split-on-export, guard B10).

import type { z } from 'zod';
import type { SportCode, TargetEventSchema, TrainingGoal } from '../api/contracts';

export type TargetEvent = z.infer<typeof TargetEventSchema>;

export interface StepObjetivosViewProps {
  /** `code` de los deportes seleccionados (para el form de competición). */
  sports: ReadonlyArray<SportCode>;
  /** `code` → nombre del catálogo; sin entrada, se rotula con el propio `code`. */
  sportNames: Readonly<Record<SportCode, string>>;
  goals: ReadonlyArray<TrainingGoal>;
  /** Objetivos recomendados (badge "sugerido"). */
  recommendedGoals: ReadonlyArray<TrainingGoal>;
  event: TargetEvent | null;
  showEventForm: boolean;
  aiMessage: string;
  aiResponse: string | null;
  saving: boolean;
  canProceed: boolean;
  onToggleGoal: (goal: TrainingGoal) => void;
  onCommitEvent: (event: TargetEvent | null) => void;
  onShowEventForm: (show: boolean) => void;
  onAiMessageChange: (value: string) => void;
  onRefineWithAi: () => void;
  onNext: () => Promise<boolean> | boolean;
}
