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
import { REGISTER_DICTIONARIES } from '@/lib/i18n/dictionaries/register';
import { useDict } from '@/lib/i18n/provider';
import type { AuthInitialIntent } from '../api/contracts';

import { RegisterWelcomeView } from './register-welcome-view';

export function RegisterWelcomeContainer() {
  const router = useLocalizedRouter();
  const t = useDict(REGISTER_DICTIONARIES);
  const { email, username, initial_intent, setInitialIntent } = useRegisterStore();

  const [selected, setSelected] = useState<AuthInitialIntent>(initial_intent ?? 'athlete');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Si llega aquí sin email del store, hubo refresh — vuelve a Step 1.
    if (!email) router.replace(ROUTES.auth.signUp());
  }, [email, router]);

  function persistAndContinue(intent: AuthInitialIntent | null) {
    setSubmitting(true);
    if (intent) setInitialIntent(intent);
    // En backend real: PATCH /users/me { initial_intent }. En mock no hace falta.
    // Cookie auth ya seteada en Step 2. R004 onboarding atleta — primer paso obligatorio.
    // CRITICO: navegar PRIMERO y luego limpiar el store (si reseteamos antes, el
    // useEffect detecta `!email` y dispara router.replace, que termina en /inicio).
    router.push(ROUTES.onboarding.welcome());
    router.refresh();
  }

  if (!email) return null;

  const greeting = username ? (username.split(' ')[0] ?? null) : null;

  return (
    <RegisterWelcomeView
      greeting={greeting}
      selected={selected}
      submitting={submitting}
      texts={{
        title: t.step3.title,
        subtitle: t.step3.subtitle,
        cardAthleteTitle: t.step3.card_athlete_title,
        cardAthleteBody: t.step3.card_athlete_body,
        cardProTitle: t.step3.card_pro_title,
        cardProBody: t.step3.card_pro_body,
        cardBusinessTitle: t.step3.card_business_title,
        cardBusinessBody: t.step3.card_business_body,
        intentExplanation: t.step3.intent_explanation,
        rnNote: t.step3.rn_note,
        submit: t.step3.submit,
        submitLoading: t.step3.submit_loading,
        skip: t.step3.skip,
      }}
      onSelect={setSelected}
      onContinue={() => persistAndContinue(selected)}
      onSkip={() => persistAndContinue(null)}
    />
  );
}
