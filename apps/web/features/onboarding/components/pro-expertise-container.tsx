'use client';

// ProExpertiseContainer — wiring de R005.C003 (Deportes y especialización).
//
// Patrón canónico: draft vía useProOnboardingStore, validación con
// EspecializacionStepSchema (min 1, max 3 deportes + principal) y persistencia
// vía useSaveOnboardingStepMutation → PUT /onboarding/step/especializacion.

import { EspecializacionStepSchema, type SportCode } from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useProOnboardingStore } from '@/lib/onboarding/pro-onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { useState } from 'react';

import { useSaveOnboardingStepMutation } from '../api/queries';
import { useOnboardingSportCatalog } from '../lib/sport-options';
import { ProExpertiseView } from './pro-expertise-view';

const MAX_SPORTS = 3;

export function ProExpertiseContainer() {
  const router = useLocalizedRouter();
  const catalog = useOnboardingSportCatalog();
  const draft = useProOnboardingStore((s) => s.responses.expertise);
  const patchStep = useProOnboardingStore((s) => s.patchStep);
  const saveStep = useProOnboardingStore((s) => s.saveStep);
  const saveMutation = useSaveOnboardingStepMutation();

  const [selected, setSelected] = useState<SportCode[]>(draft?.sports ?? []);
  const [primary, setPrimary] = useState<SportCode | null>(draft?.primary_sport ?? null);
  const [certifications, setCerts] = useState<string[]>(draft?.certifications ?? []);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function persist(next: {
    sports?: SportCode[];
    primary_sport?: SportCode | null;
    certifications?: string[];
  }) {
    // El draft del store es Partial<EspecializacionStep> (primary_sport no-nullable);
    // omitimos primary_sport mientras sea null en lugar de persistir null.
    const { primary_sport, ...rest } = next;
    patchStep('expertise', primary_sport ? { ...rest, primary_sport } : rest);
  }

  function toggleSport(code: SportCode) {
    const wasSelected = selected.includes(code);
    if (!wasSelected && selected.length >= MAX_SPORTS) return;
    const nextSelected = wasSelected ? selected.filter((s) => s !== code) : [...selected, code];
    const nextPrimary = wasSelected
      ? primary === code
        ? (nextSelected[0] ?? null)
        : primary
      : selected.length === 0
        ? code
        : primary;
    setSelected(nextSelected);
    setPrimary(nextPrimary);
    persist({ sports: nextSelected, primary_sport: nextPrimary });
  }

  function makePrimary(code: SportCode) {
    if (!selected.includes(code)) return;
    setPrimary(code);
    persist({ sports: selected, primary_sport: code });
  }

  function addCertification(value: string) {
    if (certifications.includes(value) || certifications.length >= 20) return;
    const next = [...certifications, value];
    setCerts(next);
    persist({ certifications: next });
  }

  function removeCertification(value: string) {
    const next = certifications.filter((c) => c !== value);
    setCerts(next);
    persist({ certifications: next });
  }

  const canProceed = selected.length > 0 && primary != null;

  async function handleNext() {
    if (saveMutation.isPending) return;
    const parsed = EspecializacionStepSchema.safeParse({
      sports: selected,
      primary_sport: primary,
      certifications,
    });
    if (!parsed.success) {
      setErrorMessage('Selecciona al menos un deporte y marca tu especialización principal.');
      return;
    }
    setErrorMessage(null);
    try {
      await saveMutation.mutateAsync({
        step: 'especializacion',
        data: parsed.data,
      });
      saveStep('expertise', parsed.data);
      router.push(ROUTES.onboarding.pro.verifyIdentity());
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido guardar tu especialización. Inténtalo de nuevo.',
      );
    }
  }

  return (
    <ProExpertiseView
      sports={catalog.options}
      catalogPending={catalog.isPending}
      catalogError={catalog.isError}
      catalogEmpty={catalog.isEmpty}
      onRetryCatalog={catalog.retry}
      selected={selected}
      primary={primary}
      certifications={certifications}
      saving={saveMutation.isPending}
      canProceed={canProceed}
      errorMessage={errorMessage ?? undefined}
      onToggleSport={toggleSport}
      onMakePrimary={makePrimary}
      onAddCertification={addCertification}
      onRemoveCertification={removeCertification}
      onBack={() => router.push(ROUTES.onboarding.pro.details())}
      onSkip={() => router.push(`${ROUTES.app.home()}?onboarding_skipped=1`)}
      onNext={handleNext}
    />
  );
}
