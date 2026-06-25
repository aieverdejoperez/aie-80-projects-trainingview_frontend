'use client';

// StepDeportesContainer — wiring del Step 3 (Deportes).
//
// Estado local de selección + primary, parche al store (draft), validación Zod y
// persistencia vía useSaveOnboardingStepMutation. Renderiza StepDeportesView.
// Migrado de components/onboarding/step-deportes.tsx (TV-526).

import { DeportesStepSchema, type SportSlug } from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { useMemo, useState } from 'react';

import { useSaveOnboardingStepMutation } from '../api/queries';
import { StepDeportesView } from './step-deportes-view';

const AI_SUGGESTION: ReadonlyArray<SportSlug> = ['running', 'strength'];

export function StepDeportesContainer() {
  const t = useDict(ONBOARDING_DICTIONARIES);
  const draft = useOnboardingStore((s) => s.responses.deportes);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);
  const saveMutation = useSaveOnboardingStepMutation();

  const [selected, setSelected] = useState<SportSlug[]>(draft?.sports ?? []);
  const [primary, setPrimary] = useState<SportSlug | null>(draft?.primary_sport ?? null);
  const [touched, setTouched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function toggle(slug: SportSlug) {
    const wasSelected = selected.includes(slug);
    const next = wasSelected ? selected.filter((s) => s !== slug) : [...selected, slug];
    // Auto-asigna principal al primero seleccionado.
    const newPrimary = wasSelected
      ? primary === slug
        ? (next[0] ?? null)
        : primary
      : selected.length === 0
        ? slug
        : primary;
    setSelected(next);
    setPrimary(newPrimary);
    patchStep('deportes', { sports: next, primary_sport: newPrimary });
  }

  function setAsPrimary(slug: SportSlug) {
    setPrimary(slug);
    patchStep('deportes', { sports: selected, primary_sport: slug });
  }

  function applyAiSuggestion() {
    const sports = Array.from(AI_SUGGESTION);
    const primarySport = AI_SUGGESTION[0] ?? null;
    setSelected(sports);
    setPrimary(primarySport);
    patchStep('deportes', { sports, primary_sport: primarySport });
  }

  const errorEmpty = useMemo(() => touched && selected.length === 0, [touched, selected]);
  const canProceed = selected.length > 0;

  async function handleNext(): Promise<boolean> {
    setTouched(true);
    if (!canProceed) return false;
    const parsed = DeportesStepSchema.safeParse({
      sports: selected,
      primary_sport: primary,
    });
    if (!parsed.success) return false;
    setErrorMessage(null);
    try {
      await saveMutation.mutateAsync({ step: 'deportes', data: parsed.data });
      saveStep('deportes', parsed.data);
      return true;
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido guardar tus deportes. Inténtalo de nuevo.',
      );
      return false;
    }
  }

  return (
    <StepDeportesView
      selected={selected}
      primary={primary}
      sportLabels={t.deportes.sport_labels}
      errorEmpty={errorEmpty}
      errorMessage={errorMessage ?? undefined}
      saving={saveMutation.isPending}
      canProceed={canProceed}
      onToggle={toggle}
      onMakePrimary={setAsPrimary}
      onApplyAiSuggestion={applyAiSuggestion}
      onNext={handleNext}
    />
  );
}
