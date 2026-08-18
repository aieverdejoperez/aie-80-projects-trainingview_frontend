'use client';

// StepObjetivosContainer — wiring del Step 5 (Objetivos).
//
// Estado de goals + target event + chat IA (stub), objetivos recomendados,
// parche al store y persistencia (useSaveOnboardingStepMutation). Renderiza
// StepObjetivosView. Migrado de components/onboarding/step-objetivos.tsx (TV-526).

import {
  ObjetivosStepSchema,
  type SportCode,
  type TrainingGoal,
} from '@/features/onboarding/api/contracts';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { useMemo, useState } from 'react';

import { useSaveOnboardingStepMutation } from '../api/queries';
import { useOnboardingSportNames } from '../lib/sport-options';
import { StepObjetivosView } from './step-objetivos-view';
import type { TargetEvent } from './step-objetivos-view-props';

const EMPTY_SPORTS_OBJ: ReadonlyArray<SportCode> = [];

export function StepObjetivosContainer() {
  const deportesDraft = useOnboardingStore((s) => s.responses.deportes);
  const sports = deportesDraft?.sports ?? EMPTY_SPORTS_OBJ;
  const draft = useOnboardingStore((s) => s.responses.objetivos);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);
  const saveMutation = useSaveOnboardingStepMutation();
  // Solo para ROTULAR el selector de deporte del evento objetivo: los deportes ya los
  // eligió el paso anterior, así que el catálogo aquí no bloquea nada.
  const sportNames = useOnboardingSportNames();

  const [goals, setGoals] = useState<TrainingGoal[]>(draft?.goals ?? []);
  const [event, setEvent] = useState<TargetEvent | null>(draft?.target_event ?? null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);

  function toggleGoal(g: TrainingGoal) {
    const next = goals.includes(g) ? goals.filter((x) => x !== g) : [...goals, g];
    setGoals(next);
    patchStep('objetivos', { goals: next, target_event: event });
  }

  function commitEvent(next: TargetEvent | null) {
    setEvent(next);
    patchStep('objetivos', { goals, target_event: next });
  }

  function refineWithAi() {
    if (!aiMessage.trim()) return;
    // Stub IA: respuesta determinista para demo. Backend SIKU real conectará.
    setAiResponse(
      'Perfecto. Apuntaré tu objetivo en SIKU y, cuando definamos la frecuencia, planificaré bloques de carga progresiva con un tapering de 2 semanas antes del evento.',
    );
  }

  const recommendedGoals = useMemo<ReadonlyArray<TrainingGoal>>(() => {
    if (event) return ['competition_prep', 'performance'];
    if (sports.includes('strength')) return ['strength_gain', 'performance'];
    if (sports.length === 0) return ['fun', 'maintenance'];
    return ['performance', 'maintenance'];
  }, [event, sports]);

  const canProceed = goals.length > 0;

  async function handleNext(): Promise<boolean> {
    if (!canProceed) return false;
    const payload = ObjetivosStepSchema.safeParse({
      goals,
      target_event: event,
    });
    if (!payload.success) return false;
    try {
      await saveMutation.mutateAsync({ step: 'objetivos', data: payload.data });
      saveStep('objetivos', payload.data);
      return true;
    } catch {
      return false;
    }
  }

  return (
    <StepObjetivosView
      sports={sports}
      sportNames={sportNames}
      goals={goals}
      recommendedGoals={recommendedGoals}
      event={event}
      showEventForm={showEventForm}
      aiMessage={aiMessage}
      aiResponse={aiResponse}
      saving={saveMutation.isPending}
      canProceed={canProceed}
      onToggleGoal={toggleGoal}
      onCommitEvent={commitEvent}
      onShowEventForm={setShowEventForm}
      onAiMessageChange={setAiMessage}
      onRefineWithAi={refineWithAi}
      onNext={handleNext}
    />
  );
}
