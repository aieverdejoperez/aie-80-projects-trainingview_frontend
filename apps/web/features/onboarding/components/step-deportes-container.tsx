'use client';

// StepDeportesContainer — wiring del Step 3 (Deportes).
//
// Estado local de selección + primary, parche al store (draft), validación Zod y
// persistencia vía useSaveOnboardingStepMutation. Renderiza StepDeportesView.
// Migrado de components/onboarding/step-deportes.tsx (TV-526).
//
// La LISTA de deportes ya no vive aquí ni en ningún otro archivo del frontend: sale
// del catálogo (`useOnboardingSportCatalog`, que envuelve `useSportsQuery`). Lo que se
// persiste es el `code` del catálogo, tal cual llega.

import { DeportesStepSchema, type SportCode } from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { useMemo, useState } from 'react';

import { useSaveOnboardingStepMutation } from '../api/queries';
import { useOnboardingSportCatalog } from '../lib/sport-options';
import { StepDeportesView } from './step-deportes-view';

/**
 * Pista FE-first de la sugerencia SIKU, mientras SIKU no la sirva por API.
 *
 * NO es un catálogo ni puede crecer hasta parecerlo: son dos `code` de arranque
 * habituales que se CONTRASTAN contra el catálogo antes de ofrecerse. Si el catálogo no
 * los trae, el panel de sugerencia no se pinta — nunca se sugiere un deporte que la
 * rejilla de al lado no ofrece.
 *
 * TODO(SIKU): sustituir por la sugerencia real en cuanto exista el endpoint; entonces
 * esta constante desaparece.
 */
const SIKU_SUGGESTED_SPORT_CODES: ReadonlyArray<SportCode> = ['running', 'gimnasio'];

export function StepDeportesContainer() {
  const draft = useOnboardingStore((s) => s.responses.deportes);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);
  const saveMutation = useSaveOnboardingStepMutation();
  const catalog = useOnboardingSportCatalog();

  const [selected, setSelected] = useState<SportCode[]>(draft?.sports ?? []);
  const [primary, setPrimary] = useState<SportCode | null>(draft?.primary_sport ?? null);
  const [touched, setTouched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /** Sugerencia SIKU filtrada por lo que el catálogo ofrece de verdad. */
  const suggested = useMemo(
    () =>
      SIKU_SUGGESTED_SPORT_CODES.map((code) => catalog.optionByCode.get(code)).filter(
        (option) => option !== undefined,
      ),
    [catalog.optionByCode],
  );

  function toggle(code: SportCode) {
    const wasSelected = selected.includes(code);
    const next = wasSelected ? selected.filter((s) => s !== code) : [...selected, code];
    // Auto-asigna principal al primero seleccionado.
    const newPrimary = wasSelected
      ? primary === code
        ? (next[0] ?? null)
        : primary
      : selected.length === 0
        ? code
        : primary;
    setSelected(next);
    setPrimary(newPrimary);
    patchStep('deportes', { sports: next, primary_sport: newPrimary });
  }

  function setAsPrimary(code: SportCode) {
    setPrimary(code);
    patchStep('deportes', { sports: selected, primary_sport: code });
  }

  function applyAiSuggestion() {
    const sports = suggested.map((option) => option.code);
    if (sports.length === 0) return;
    const primarySport = sports[0] ?? null;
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
      sports={catalog.options}
      catalogPending={catalog.isPending}
      catalogError={catalog.isError}
      catalogEmpty={catalog.isEmpty}
      onRetryCatalog={catalog.retry}
      selected={selected}
      primary={primary}
      suggestedSportNames={suggested.map((option) => option.name)}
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
