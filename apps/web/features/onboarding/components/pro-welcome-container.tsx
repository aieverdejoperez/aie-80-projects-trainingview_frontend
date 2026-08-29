'use client';

// ProWelcomeContainer — wiring de /onboarding/pro (R005.C001, rama coach/pro
// elegida en el Paso 2 del registro). Lee el nombre del register store para el
// saludo. R005.C002+ (datos profesionales, KYC, Stripe...) aún no existen:
// "Empezar configuración" aterriza en home como placeholder hasta construirlos.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useState } from 'react';

import { useRegisterStore } from '@/lib/auth/register-store';
import { useActiveRoleStore } from '@/lib/nav/active-role';
import { ROUTES } from '@/lib/routes/gen';

import { ProWelcomeView } from './pro-welcome-view';

export function ProWelcomeContainer() {
  const router = useLocalizedRouter();
  const username = useRegisterStore((s) => s.username);
  const addProfile = useActiveRoleStore((s) => s.addProfile);
  const [submitting, setSubmitting] = useState(false);

  const greeting = username ? (username.split(' ')[0] ?? null) : null;

  function handleStart() {
    setSubmitting(true);
    addProfile('entrenador');
    // TODO(R005.C002): cuando exista el paso "Datos profesionales", navegar ahí.
    router.push(ROUTES.app.home());
    router.refresh();
  }

  function handleSkip() {
    addProfile('entrenador');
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
