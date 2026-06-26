'use client';

// ProExpertiseContainer — wiring de R005.C003 (Deportes y especialización).
//
// Patrón canónico: draft vía useProOnboardingStore, validación con
// EspecializacionStepSchema (min 1, max 3 deportes + principal) y persistencia
// vía useSaveOnboardingStepMutation → PUT /onboarding/step/especializacion.

import { EspecializacionStepSchema, type SportSlug } from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { useProOnboardingStore } from '@/lib/onboarding/pro-onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { useState } from 'react';

import { useSaveOnboardingStepMutation } from '../api/queries';
import { ProExpertiseView } from './pro-expertise-view';

const MAX_SPORTS = 3;

export function ProExpertiseContainer() {
  const router = useLocalizedRouter();
  const sportLabels = useDict(ONBOARDING_DICTIONARIES).deportes.sport_labels;
  const draft = useProOnboardingStore((s) => s.responses.expertise);
  const patchStep = useProOnboardingStore((s) => s.patchStep);
  const saveStep = useProOnboardingStore((s) => s.saveStep);
  const saveMutation = useSaveOnboardingStepMutation();

  const [selected, setSelected] = useState<SportSlug[]>(draft?.sports ?? []);
  const [primary, setPrimary] = useState<SportSlug | null>(draft?.primary_sport ?? null);
  const [certifications, setCerts] = useState<string[]>(draft?.certifications ?? []);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function persist(next: {
    sports?: SportSlug[];
    primary_sport?: SportSlug | null;
    certifications?: string[];
  }) {
    // El draft del store es Partial<EspecializacionStep> (primary_sport no-nullable);
    // omitimos primary_sport mientras sea null en lugar de persistir null.
    const { primary_sport, ...rest } = next;
    patchStep('expertise', primary_sport ? { ...rest, primary_sport } : rest);
  }

  function toggleSport(slug: SportSlug) {
    const wasSelected = selected.includes(slug);
    if (!wasSelected && selected.length >= MAX_SPORTS) return;
    const nextSelected = wasSelected ? selected.filter((s) => s !== slug) : [...selected, slug];
    const nextPrimary = wasSelected
      ? primary === slug
        ? (nextSelected[0] ?? null)
        : primary
      : selected.length === 0
        ? slug
        : primary;
    setSelected(nextSelected);
    setPrimary(nextPrimary);
    persist({ sports: nextSelected, primary_sport: nextPrimary });
  }

  function makePrimary(slug: SportSlug) {
    if (!selected.includes(slug)) return;
    setPrimary(slug);
    persist({ sports: selected, primary_sport: slug });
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
      selected={selected}
      primary={primary}
      certifications={certifications}
      sportLabels={sportLabels}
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
