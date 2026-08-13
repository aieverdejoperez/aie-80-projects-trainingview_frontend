'use client';

// ProSessionTourContainer — wiring de R005.C008 (Tour de sesión).
//
// Pantalla informativa (preview del editor SIKU): no persiste datos. Solo navega
// al siguiente paso del wizard (invite-athlete) o atrás (services).

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';

import { ProSessionTourView } from './pro-session-tour-view';

export function ProSessionTourContainer() {
  const router = useLocalizedRouter();

  return (
    <ProSessionTourView
      onBack={() => router.push(ROUTES.onboarding.pro.services())}
      onSkip={() => router.push(`${ROUTES.app.home()}?onboarding_skipped=1`)}
      onNext={() => router.push(ROUTES.onboarding.pro.inviteAthlete())}
    />
  );
}
