'use client';

// StepPreferenciasContainer — wiring del Step 6 (Preferencias, FINAL).
//
// Estado de frecuencia/duración/disponibilidad/integraciones/salud/SIKU, conexión
// de integraciones (useStartIntegrationOAuthMutation), persistencia del paso
// (useSaveOnboardingStepMutation) y cierre del wizard (useCompleteOnboardingMutation
// → redirect a /home). Renderiza StepPreferenciasView.
// Migrado de components/onboarding/step-preferencias.tsx (TV-526).

import {
  type IntegrationProvider,
  PreferenciasStepSchema,
  type SessionDuration,
} from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useActiveRoleStore } from '@/lib/nav/active-role';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { useState } from 'react';

import { useTrack } from '@/shared/analytics';

import {
  useCompleteOnboardingMutation,
  useSaveOnboardingStepMutation,
  useStartIntegrationOAuthMutation,
} from '../api/queries';
import { StepPreferenciasView } from './step-preferencias-view';
import type {
  IntegrationStatus,
  PreferenciasIntegrations,
  SikuTone,
} from './step-preferencias-view-props';

export function StepPreferenciasContainer() {
  const router = useLocalizedRouter();
  const track = useTrack();
  const draft = useOnboardingStore((s) => s.responses.preferencias);
  const patchStep = useOnboardingStore((s) => s.patchStep);
  const saveStep = useOnboardingStore((s) => s.saveStep);
  const resetOnboarding = useOnboardingStore((s) => s.reset);

  const saveMutation = useSaveOnboardingStepMutation();
  const completeMutation = useCompleteOnboardingMutation();
  const integrationMutation = useStartIntegrationOAuthMutation();

  const [weekly, setWeekly] = useState<number>(draft?.weekly_sessions ?? 3);
  const [duration, setDuration] = useState<SessionDuration>(draft?.session_duration ?? '60');
  const [matrix, setMatrix] = useState<Record<string, boolean>>(() => {
    const m: Record<string, boolean> = {};
    if (draft?.availability) {
      for (const slot of draft.availability) {
        m[`${slot.day}-${slot.hour}`] = true;
      }
    } else {
      // Default: tarde (19h) Lun-Vie + mañana Sáb-Dom
      for (let d = 0; d < 5; d++) m[`${d}-19`] = true;
      m['5-9'] = true;
      m['6-10'] = true;
    }
    return m;
  });
  const [integrations, setIntegrations] = useState<PreferenciasIntegrations>(() => ({
    garmin: draft?.integrations?.garmin ? 'connected' : 'idle',
    strava: draft?.integrations?.strava ? 'connected' : 'idle',
    apple_health: draft?.integrations?.apple_health ? 'connected' : 'idle',
  }));
  const [healthConsent, setHealthConsent] = useState<boolean>(
    draft?.health?.consent_given ?? false,
  );
  const [sikuTone, setSikuTone] = useState<SikuTone>(draft?.siku_tone ?? 'friendly');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleWeeklyChange(v: number) {
    setWeekly(v);
    patchStep('preferencias', { weekly_sessions: v });
  }

  function handleDurationChange(d: SessionDuration) {
    setDuration(d);
    patchStep('preferencias', { session_duration: d });
  }

  function toggleSlot(day: number, slot: 'morning' | 'midday' | 'evening') {
    const hour = slot === 'morning' ? 9 : slot === 'midday' ? 14 : 19;
    const key = `${day}-${hour}`;
    const next = { ...matrix, [key]: !matrix[key] };
    setMatrix(next);
    patchStep('preferencias', {
      availability: Object.entries(next)
        .filter(([, v]) => v)
        .map(([k]) => {
          const [d, h] = k.split('-').map(Number) as [number, number];
          return { day: d, hour: h };
        }),
    });
  }

  async function handleConnect(provider: IntegrationProvider) {
    setIntegrations((p) => ({ ...p, [provider]: 'connecting' }));
    setErrorMessage(null);
    try {
      await integrationMutation.mutateAsync({
        provider,
        return_to: ROUTES.onboarding.preferences(),
      });
      await new Promise((r) => setTimeout(r, 700));
      const next: PreferenciasIntegrations = {
        ...integrations,
        [provider]: 'connected' as IntegrationStatus,
      };
      setIntegrations(next);
      patchStep('preferencias', {
        integrations: {
          garmin: next.garmin === 'connected',
          strava: next.strava === 'connected',
          apple_health: next.apple_health === 'connected',
        },
      });
    } catch (error) {
      setIntegrations((p) => ({ ...p, [provider]: 'idle' }));
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido conectar la integración. Inténtalo de nuevo.',
      );
    }
  }

  function handleHealthConsentChange(value: boolean) {
    setHealthConsent(value);
    patchStep('preferencias', { health: { consent_given: value } });
  }

  function handleSikuToneChange(tone: SikuTone) {
    setSikuTone(tone);
    patchStep('preferencias', { siku_tone: tone });
  }

  async function handleNext(): Promise<boolean> {
    setSaving(true);
    setErrorMessage(null);
    try {
      const availability = Object.entries(matrix)
        .filter(([, v]) => v)
        .map(([k]) => {
          const [d, h] = k.split('-').map(Number) as [number, number];
          return { day: d, hour: h };
        });

      const payload = PreferenciasStepSchema.safeParse({
        weekly_sessions: weekly,
        session_duration: duration,
        availability,
        integrations: {
          garmin: integrations.garmin === 'connected',
          strava: integrations.strava === 'connected',
          apple_health: integrations.apple_health === 'connected',
        },
        health: { consent_given: healthConsent },
        siku_tone: sikuTone,
      });
      if (!payload.success) return false;
      await saveMutation.mutateAsync({
        step: 'preferencias',
        data: payload.data,
      });
      saveStep('preferencias', payload.data);
      // Último paso del wizard → POST /onboarding/complete y redirect a Dashboard.
      // RN-01-041: tras completar onboarding, push a /home con flag de bienvenida tour.
      const result = await completeMutation.mutateAsync();
      track('onboarding.complete');
      const target = result.redirect_to ?? ROUTES.app.home();
      useActiveRoleStore.getState().addProfile('deportista');
      resetOnboarding();
      router.push(`${target}?onboarding_completed=1`);
      router.refresh();
      return false; // evita doble navegación: WizardShell no debe push (no hay next).
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido completar el onboarding. Inténtalo de nuevo.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <StepPreferenciasView
      weekly={weekly}
      duration={duration}
      matrix={matrix}
      integrations={integrations}
      healthConsent={healthConsent}
      sikuTone={sikuTone}
      saving={saving}
      errorMessage={errorMessage ?? undefined}
      onWeeklyChange={handleWeeklyChange}
      onDurationChange={handleDurationChange}
      onToggleSlot={toggleSlot}
      onConnect={handleConnect}
      onHealthConsentChange={handleHealthConsentChange}
      onSikuToneChange={handleSikuToneChange}
      onNext={handleNext}
    />
  );
}
