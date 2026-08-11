'use client';

// ProDetailsContainer — wiring de R005.C002 (Datos profesionales).
//
// Patrón canónico (step-deportes-container): draft vía useProOnboardingStore,
// validación con DatosProfesionalesStepSchema (Zod) y persistencia vía
// useSaveOnboardingStepMutation → PUT /onboarding/step/datos-profesionales.
// Navega al siguiente paso (expertise) sólo si el save resuelve.

import {
  DatosProfesionalesStepSchema,
  type WorkModality,
} from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useProOnboardingStore } from '@/lib/onboarding/pro-onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { useState } from 'react';

import { useSaveOnboardingStepMutation } from '../api/queries';
import { useOnboardingSportNames } from '../lib/sport-options';
import { ProDetailsView } from './pro-details-view';

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TV';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase() || 'TV';
}

export function ProDetailsContainer() {
  const router = useLocalizedRouter();
  // Solo rotula la vista previa; el catálogo no bloquea esta pantalla.
  const sportNames = useOnboardingSportNames();
  const draft = useProOnboardingStore((s) => s.responses.details);
  const expertiseDraft = useProOnboardingStore((s) => s.responses.expertise);
  const patchStep = useProOnboardingStore((s) => s.patchStep);
  const saveStep = useProOnboardingStore((s) => s.saveStep);
  const saveMutation = useSaveOnboardingStepMutation();

  const [professionalName, setName] = useState(draft?.professional_name ?? '');
  const [publicAlias, setAlias] = useState(draft?.public_alias ?? '');
  const [bio, setBio] = useState(draft?.bio ?? '');
  const [languages, setLanguages] = useState<string[]>(draft?.languages ?? []);
  const [yearsExperience, setYears] = useState(
    draft?.years_experience != null ? String(draft.years_experience) : '',
  );
  const [baseLocation, setLocation] = useState(draft?.base_location ?? '');
  const [workModality, setModality] = useState<WorkModality>(draft?.work_modality ?? 'remote');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function patch(partial: Record<string, unknown>) {
    patchStep('details', partial);
  }

  function update<T>(setter: (v: T) => void, key: string) {
    return (value: T) => {
      setter(value);
      patch({ [key]: value });
    };
  }

  function addLanguage(value: string) {
    if (languages.includes(value) || languages.length >= 12) return;
    const next = [...languages, value];
    setLanguages(next);
    patch({ languages: next });
  }

  function removeLanguage(value: string) {
    const next = languages.filter((l) => l !== value);
    setLanguages(next);
    patch({ languages: next });
  }

  const canProceed = professionalName.trim().length >= 2 && publicAlias.trim().length >= 2;

  const yearsNumber = (() => {
    const n = Number.parseInt(yearsExperience, 10);
    return Number.isFinite(n) ? n : null;
  })();

  async function handleNext() {
    if (saveMutation.isPending) return;
    const parsed = DatosProfesionalesStepSchema.safeParse({
      professional_name: professionalName.trim(),
      public_alias: publicAlias.trim(),
      bio: bio.trim() || null,
      languages,
      years_experience: yearsNumber,
      base_location: baseLocation.trim() || null,
      work_modality: workModality,
      avatar_url: draft?.avatar_url ?? null,
    });
    if (!parsed.success) {
      setErrorMessage(
        'Revisa los campos: necesitamos al menos nombre profesional y alias público.',
      );
      return;
    }
    setErrorMessage(null);
    try {
      await saveMutation.mutateAsync({
        step: 'datos-profesionales',
        data: parsed.data,
      });
      saveStep('details', parsed.data);
      router.push(ROUTES.onboarding.pro.expertise());
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(apiError.message || 'No hemos podido guardar tus datos. Inténtalo de nuevo.');
    }
  }

  // Deporte principal para la vista previa: si ya eligió en expertise, lo refleja.
  const previewSport = expertiseDraft?.primary_sport
    ? (sportNames[expertiseDraft.primary_sport] ?? expertiseDraft.primary_sport)
    : null;

  return (
    <ProDetailsView
      professionalName={professionalName}
      publicAlias={publicAlias}
      bio={bio}
      languages={languages}
      yearsExperience={yearsExperience}
      baseLocation={baseLocation}
      workModality={workModality}
      initials={initialsFrom(professionalName)}
      previewSport={previewSport}
      saving={saveMutation.isPending}
      canProceed={canProceed}
      errorMessage={errorMessage ?? undefined}
      onNameChange={update(setName, 'professional_name')}
      onAliasChange={update(setAlias, 'public_alias')}
      onBioChange={update(setBio, 'bio')}
      onAddLanguage={addLanguage}
      onRemoveLanguage={removeLanguage}
      onYearsChange={update(setYears, 'years_experience')}
      onLocationChange={update(setLocation, 'base_location')}
      onModalityChange={update(setModality, 'work_modality')}
      onBack={() => router.push(ROUTES.onboarding.pro())}
      onSkip={() => router.push(`${ROUTES.app.home()}?onboarding_skipped=1`)}
      onNext={handleNext}
    />
  );
}
