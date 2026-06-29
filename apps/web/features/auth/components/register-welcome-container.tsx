'use client';

import { ROUTES } from '@/lib/routes/gen';
// RegisterWelcomeContainer — wiring de /register/welcome (paso 3 wizard registro).
//
// Lee email + username del register store; selecciona initial_intent;
// navega a /onboarding/bienvenida. View incluye su propio shell v2.
//
// RN-A-000: solo persiste users.initial_intent, no asigna role.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useEffect, useState } from 'react';

import { useRegisterStore } from '@/lib/auth/register-store';
import type { AuthInitialIntent } from '../api/contracts';

import { RegisterWelcomeView } from './register-welcome-view';

export function RegisterWelcomeContainer() {
  const router = useLocalizedRouter();
  const { email, initial_intent, setInitialIntent } = useRegisterStore();

  const [selected, setSelected] = useState<AuthInitialIntent>(initial_intent ?? 'athlete');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Si llega aquí sin email del store, hubo refresh — vuelve a Step 1.
    if (!email) router.replace(ROUTES.auth.signUp());
  }, [email, router]);

  function persistAndContinue(intent: AuthInitialIntent | null) {
    setSubmitting(true);
    if (intent) setInitialIntent(intent);
    // Athlete va directo al dashboard (onboarding opcional post-registro).
    // Pro y business están deshabilitadas en la UI (Próximamente).
    const destination =
      intent === 'pro'
        ? ROUTES.onboarding.pro()
        : intent === 'business'
          ? ROUTES.onboarding.business()
          : ROUTES.app.home();
    router.push(destination);
  }

  if (!email) return null;

  return (
    <RegisterWelcomeView
      selected={selected}
      submitting={submitting}
      onSelect={setSelected}
      onContinue={() => persistAndContinue(selected)}
      onSkip={() => persistAndContinue(null)}
      onBack={() => router.push(ROUTES.auth.signUp.verify())}
    />
  );
}
