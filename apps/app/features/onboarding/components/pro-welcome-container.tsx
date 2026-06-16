'use client';

// ProWelcomeContainer — wiring de /onboarding/pro (R005.C001, rama coach/pro
// elegida en el Paso 2 del registro). Lee el nombre del register store para el
// saludo. "Empezar configuración" entra al wizard coach (R005.C002 datos
// profesionales); "Saltar y explorar primero" va a home.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useState } from 'react';

import { useRegisterStore } from '@/lib/auth/register-store';
import { ROUTES } from '@/lib/routes/gen';

import { ProWelcomeView } from './pro-welcome-view';

export function ProWelcomeContainer() {
  const router = useLocalizedRouter();
  const username = useRegisterStore((s) => s.username);
  const [submitting, setSubmitting] = useState(false);

  const greeting = username ? (username.split(' ')[0] ?? null) : null;

  function handleStart() {
    setSubmitting(true);
    router.push(ROUTES.onboarding.pro.details());
  }

  function handleSkip() {
    router.push(`${ROUTES.app.home()}?onboarding_skipped=1`);
    router.refresh();
  }

  return (
    <ProWelcomeView
      greeting={greeting}
      submitting={submitting}
      onStart={handleStart}
      onSkip={handleSkip}
    />
  );
}
