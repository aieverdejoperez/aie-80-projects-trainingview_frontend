// step-nivel-view-props.ts — CONTRATO de la pantalla Nivel (frame R004.C030).
// SSoT de la costura view↔container (split-on-export, guard B10).

import type { ExperienceLevel, SportCode } from '../api/contracts';

export type NivelMode = 'choose' | 'manual' | 'ai_intro' | 'ai_quiz' | 'ai_result';

export interface NivelEntry {
  sport: SportCode;
  level: ExperienceLevel;
  experience_years: number;
  ai_calibrated: boolean;
}

export interface StepNivelViewProps {
  /** `code` de los deportes seleccionados en el paso anterior. */
  sports: ReadonlyArray<SportCode>;
  /**
   * `code` → nombre del catálogo. Un código que el catálogo no resuelva (deporte dado
   * de baja después de elegirlo, o catálogo en vuelo) se rotula con el propio código:
   * feo, pero nunca con el nombre de otro deporte.
   */
  sportNames: Readonly<Record<SportCode, string>>;
  /** Niveles por deporte (estado del formulario). */
  entries: ReadonlyArray<NivelEntry>;
  mode: NivelMode;
  /** Deporte activo del quiz IA. */
  quizSport: SportCode | null;
  /** Índice de la pregunta actual del quiz (0-based). */
  quizIdx: number;
  /** Resultado de la calibración IA, null si aún no hay. */
  aiResult: ExperienceLevel | null;
  saving: boolean;
  canProceed: boolean;
  onSetMode: (mode: NivelMode) => void;
  onUpdateEntry: <K extends keyof NivelEntry>(
    sport: SportCode,
    key: K,
    value: NivelEntry[K],
  ) => void;
  onSetQuizSport: (sport: SportCode) => void;
  onBeginQuiz: () => void;
  onAnswerQuiz: (score: number) => void;
  onNext: () => Promise<boolean> | boolean;
}
