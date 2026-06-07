// step-nivel-view-props.ts — CONTRATO de la pantalla Nivel (frame R004.C030).
// SSoT de la costura view↔container (split-on-export, guard B10).

import type { ExperienceLevel, SportSlug } from '../api/contracts';

export type NivelMode = 'choose' | 'manual' | 'ai_intro' | 'ai_quiz' | 'ai_result';

export interface NivelEntry {
  sport: SportSlug;
  level: ExperienceLevel;
  experience_years: number;
  ai_calibrated: boolean;
}

export interface StepNivelViewProps {
  /** Deportes seleccionados en el paso anterior. */
  sports: ReadonlyArray<SportSlug>;
  /** Niveles por deporte (estado del formulario). */
  entries: ReadonlyArray<NivelEntry>;
  mode: NivelMode;
  /** Deporte activo del quiz IA. */
  quizSport: SportSlug | null;
  /** Índice de la pregunta actual del quiz (0-based). */
  quizIdx: number;
  /** Resultado de la calibración IA, null si aún no hay. */
  aiResult: ExperienceLevel | null;
  saving: boolean;
  canProceed: boolean;
  onSetMode: (mode: NivelMode) => void;
  onUpdateEntry: <K extends keyof NivelEntry>(
    sport: SportSlug,
    key: K,
    value: NivelEntry[K],
  ) => void;
  onSetQuizSport: (sport: SportSlug) => void;
  onBeginQuiz: () => void;
  onAnswerQuiz: (score: number) => void;
  onNext: () => Promise<boolean> | boolean;
}
