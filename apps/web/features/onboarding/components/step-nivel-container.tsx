'use client';

// StepNivelContainer — wiring del Step 4 (Nivel).
//
// Estado de modo (manual / quiz IA), entries por deporte, scoring del quiz,
// parche al store y persistencia (useSaveOnboardingStepMutation). Renderiza
// StepNivelView. Migrado de components/onboarding/step-nivel.tsx (TV-526).

import {
  type ExperienceLevel,
  ExperienceLevelSchema,
  NivelStepSchema,
  type SportCode,
} from '@/features/onboarding/api/contracts';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { useState } from 'react';
import type { z } from 'zod';

import { useSaveOnboardingStepMutation } from '../api/queries';
import { useOnboardingSportNames } from '../lib/sport-options';
import { StepNivelView } from './step-nivel-view';
import type { NivelEntry, NivelMode } from './step-nivel-view-props';

const QUIZ_QUESTION_COUNT = 4;

function scoreToLevel(score: number): ExperienceLevel {
  if (score <= 3) return 'beginner';
  if (score <= 6) return 'intermediate';
  if (score <= 9) return 'advanced';
  return 'elite';
}

const EMPTY_SPORTS: ReadonlyArray<SportCode> = [];

export function StepNivelContainer() {
  const deportesDraft = useOnboardingStore((s) => s.responses.deportes);
  const sports = deportesDraft?.sports ?? EMPTY_SPORTS;
  const draft = useOnboardingStore((s) => s.responses.nivel);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);
  const saveMutation = useSaveOnboardingStepMutation();
  // Solo para ROTULAR: los deportes ya los eligió el paso anterior. Si el catálogo no
  // llega, cada tarjeta se rotula con su `code` y el paso sigue siendo usable.
  const sportNames = useOnboardingSportNames();

  const initialEntries: NivelEntry[] =
    draft?.entries?.map((e) => ({
      sport: e.sport,
      level: e.level,
      experience_years: e.experience_years ?? 0,
      ai_calibrated: e.ai_calibrated ?? false,
    })) ??
    sports.map((s) => ({
      sport: s,
      level: 'intermediate' as ExperienceLevel,
      experience_years: 1,
      ai_calibrated: false,
    }));

  const [mode, setMode] = useState<NivelMode>('choose');
  const [entries, setEntries] = useState<NivelEntry[]>(initialEntries);
  const [quizSport, setQuizSport] = useState<SportCode | null>(sports[0] ?? null);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScores, setQuizScores] = useState<number[]>([]);
  const [aiResult, setAiResult] = useState<ExperienceLevel | null>(null);

  function updateEntry<K extends keyof NivelEntry>(sport: SportCode, key: K, value: NivelEntry[K]) {
    const next = entries.map((e) => (e.sport === sport ? { ...e, [key]: value } : e));
    setEntries(next);
    patchStep('nivel', { entries: next });
  }

  function beginQuiz() {
    setQuizIdx(0);
    setQuizScores([]);
    setMode('ai_quiz');
  }

  function answerQuiz(score: number) {
    const next = [...quizScores, score];
    setQuizScores(next);
    if (quizIdx < QUIZ_QUESTION_COUNT - 1) {
      setQuizIdx((i) => i + 1);
    } else {
      const total = next.reduce((s, x) => s + x, 0);
      const lvl = scoreToLevel(total);
      setAiResult(lvl);
      if (quizSport) updateEntry(quizSport, 'level', lvl);
      if (quizSport) updateEntry(quizSport, 'ai_calibrated', true);
      setMode('ai_result');
    }
  }

  const canProceed = entries.length > 0 || sports.length === 0;

  async function handleNext(): Promise<boolean> {
    if (sports.length === 0) {
      // Sin deportes seleccionados, no hay nivel — saltar paso.
      return true;
    }
    const payload: z.infer<typeof NivelStepSchema> = {
      entries: entries.map((e) => ({
        sport: e.sport,
        level: ExperienceLevelSchema.parse(e.level),
        experience_years: e.experience_years,
        ai_calibrated: e.ai_calibrated,
      })),
    };
    const parsed = NivelStepSchema.safeParse(payload);
    if (!parsed.success) return false;
    try {
      await saveMutation.mutateAsync({ step: 'nivel', data: parsed.data });
      saveStep('nivel', parsed.data);
      return true;
    } catch {
      return false;
    }
  }

  return (
    <StepNivelView
      sports={sports}
      sportNames={sportNames}
      entries={entries}
      mode={mode}
      quizSport={quizSport}
      quizIdx={quizIdx}
      aiResult={aiResult}
      saving={saveMutation.isPending}
      canProceed={canProceed}
      onSetMode={setMode}
      onUpdateEntry={updateEntry}
      onSetQuizSport={setQuizSport}
      onBeginQuiz={beginQuiz}
      onAnswerQuiz={answerQuiz}
      onNext={handleNext}
    />
  );
}
