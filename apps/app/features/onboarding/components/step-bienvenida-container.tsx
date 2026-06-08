'use client';

// StepBienvenidaContainer — wiring del Step 1 (Bienvenida).
//
// Calcula el saludo (nombre del registro/auth), arma los textos del diccionario
// + value props, y delega navegación al perfil. Renderiza StepBienvenidaView.
// Migrado de components/onboarding/step-bienvenida.tsx (TV-526).

import { useRegisterStore } from '@/lib/auth/register-store';
import { useAuthStore } from '@/lib/auth/store';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { useOnboardingStore } from '@/lib/onboarding/onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { BarChart3, Brain, Cable, Sparkles, Users } from 'lucide-react';
import { useState } from 'react';

import { StepBienvenidaView } from './step-bienvenida-view';
import type { WelcomeValueProp } from './step-bienvenida-view-props';

const VALUE_ICONS = [Brain, Cable, Users, BarChart3];

export function StepBienvenidaContainer() {
  const router = useLocalizedRouter();
  const t = useDict(ONBOARDING_DICTIONARIES);
  const goTo = useOnboardingStore((s) => s.goTo);
  const authEmail = useAuthStore((s) => s.email);
  const registerName = useRegisterStore((s) => s.username);
  const [submitting, setSubmitting] = useState(false);

  const greetingName = registerName?.split(' ')[0] ?? authEmail?.split('@')[0] ?? null;
  const headline = greetingName
    ? `Hola ${greetingName}, bienvenido a TrainingView`
    : t.bienvenida.title;

  const valueProps: WelcomeValueProp[] = t.bienvenida.value_props.map((vp, i) => ({
    icon: VALUE_ICONS[i] ?? Sparkles,
    title: vp.title,
    body: vp.body,
  }));

  function handleStart() {
    setSubmitting(true);
    goTo('perfil');
    router.push(ROUTES.onboarding.profile());
  }

  return (
    <StepBienvenidaView
      headline={headline}
      eyebrow={t.bienvenida.eyebrow}
      subtitle={t.bienvenida.subtitle}
      valueProps={valueProps}
      ctaStartLabel={submitting ? t.shell.saving : t.bienvenida.cta_start}
      laterSettingsLabel={t.shell.later_settings}
      durationMicrocopy={t.bienvenida.duration_microcopy}
      laterSettingsHref={`${ROUTES.app.home()}?onboarding_skipped=1`}
      submitting={submitting}
      onStart={handleStart}
    />
  );
}
