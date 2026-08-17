'use client';

// StepPerfilContainer — wiring del Step 2 (Perfil, OBLIGATORIO).
//
// Estado del formulario, validación inline (errores derivados), parche al store,
// persistencia del paso (useSaveOnboardingStepMutation) + sincronización del perfil
// real (syncProfileRequest, contrato propio del feature). Renderiza StepPerfilView.
// Migrado de components/onboarding/step-perfil.tsx (TV-526).

import {
  type PerfilStep,
  PerfilStepSchema,
  syncProfileRequest,
} from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useDict } from '@/lib/i18n/provider';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { useMemo, useState } from 'react';

import { useSaveOnboardingStepMutation } from '../api/queries';
import { StepPerfilView } from './step-perfil-view';
import type { PerfilTouched } from './step-perfil-view-props';

function calcAge(birthdate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) return null;
  const b = new Date(birthdate);
  const now = new Date('2026-04-26');
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age -= 1;
  return age;
}

export function StepPerfilContainer() {
  const t = useDict(ONBOARDING_DICTIONARIES);
  const draft = useOnboardingStore((s) => s.responses.perfil);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);
  const saveMutation = useSaveOnboardingStepMutation();

  const [form, setForm] = useState<Partial<PerfilStep>>({
    first_name: draft?.first_name ?? '',
    last_name: draft?.last_name ?? '',
    birthdate: draft?.birthdate ?? '',
    gender: draft?.gender ?? undefined,
    country: draft?.country ?? 'ES',
    bio: draft?.bio ?? '',
    phone: draft?.phone ?? '',
    avatar_url: draft?.avatar_url ?? null,
  });
  const [validating, setValidating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [touched, setTouched] = useState<PerfilTouched>({});
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';

  function update<K extends keyof PerfilStep>(key: K, value: PerfilStep[K] | null | undefined) {
    setForm((f) => ({ ...f, [key]: value }));
    patchStep('perfil', { [key]: value } as Partial<PerfilStep>);
  }

  function markTouched(key: keyof PerfilStep) {
    setTouched((prev) => ({ ...prev, [key]: true }));
  }

  const age = useMemo(() => (form.birthdate ? calcAge(form.birthdate) : null), [form.birthdate]);

  const errors = useMemo(() => {
    const e: Partial<Record<keyof PerfilStep, string>> = {};
    if (!form.first_name || form.first_name.trim().length < 2)
      e.first_name = t.perfil.error_required;
    if (!form.last_name || form.last_name.trim().length < 2) e.last_name = t.perfil.error_required;
    if (!form.birthdate || !/^\d{4}-\d{2}-\d{2}$/.test(form.birthdate))
      e.birthdate = t.perfil.error_required;
    else if (age !== null && age < 14) e.birthdate = t.perfil.error_min_age;
    if (!form.gender) e.gender = t.perfil.error_required;
    if (!form.country || form.country.length !== 2) e.country = t.perfil.error_required;
    return e;
  }, [form, age, t.perfil]);

  const canProceed = Object.keys(errors).length === 0;

  async function handleSave(): Promise<boolean> {
    const parsed = PerfilStepSchema.safeParse({
      first_name: form.first_name?.trim(),
      last_name: form.last_name?.trim(),
      birthdate: form.birthdate,
      gender: form.gender,
      country: form.country,
      bio: form.bio?.trim() || null,
      phone: form.phone?.trim() || null,
      avatar_url: form.avatar_url ?? null,
    });
    if (!parsed.success) {
      setTouched({
        first_name: true,
        last_name: true,
        birthdate: true,
        gender: true,
        country: true,
      });
      return false;
    }
    setValidating(true);
    setErrorMessage(null);
    try {
      await saveMutation.mutateAsync({ step: 'perfil', data: parsed.data });
      await syncProfileRequest({
        first_name: parsed.data.first_name,
        last_name: parsed.data.last_name,
        birthdate: parsed.data.birthdate,
        phone: parsed.data.phone ?? null,
        avatar_url: parsed.data.avatar_url ?? null,
        time_zone: timeZone,
      });
      saveStep('perfil', parsed.data);
      return true;
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(apiError.message || 'No hemos podido guardar tu perfil. Inténtalo de nuevo.');
      return false;
    } finally {
      setValidating(false);
    }
  }

  return (
    <StepPerfilView
      form={form}
      errors={errors}
      touched={touched}
      age={age}
      validating={validating}
      canProceed={canProceed}
      errorMessage={errorMessage ?? undefined}
      onFieldChange={update}
      onFieldBlur={markTouched}
      onNext={handleSave}
    />
  );
}
