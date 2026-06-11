'use client';

// StepBienvenidaContainer — wiring del Step 1 (Bienvenida Atleta · R004.C001).
//
// Calcula el nombre de pila (registro/auth) para el hero "BIENVENIDO {nombre}."
// y delega la navegación al primer paso real (perfil). Renderiza StepBienvenidaView.

import { useRegisterStore } from '@/lib/auth/register-store';
import { useAuthStore } from '@/lib/auth/store';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { useState } from 'react';

import { StepBienvenidaView } from './step-bienvenida-view';

export function StepBienvenidaContainer() {
  const router = useLocalizedRouter();
  const goTo = useOnboardingStore((s) => s.goTo);
  const authEmail = useAuthStore((s) => s.email);
  const registerName = useRegisterStore((s) => s.username);
  const [submitting, setSubmitting] = useState(false);

  const greeting = registerName?.split(' ')[0] ?? authEmail?.split('@')[0] ?? null;

  function handleStart() {
    setSubmitting(true);
    goTo('perfil');
    router.push(ROUTES.onboarding.profile());
  }

  return (
    <StepBienvenidaView
      greeting={greeting}
      submitting={submitting}
      onStart={handleStart}
      laterSettingsHref={`${ROUTES.app.home()}?onboarding_skipped=1`}
    />
  );
}
