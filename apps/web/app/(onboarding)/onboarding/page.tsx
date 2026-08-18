import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

// PAGE-R004-onboarding-root — Redirect canónico a la primera pantalla del wizard.
// El cliente puede haber persistido un current_step distinto en Zustand (resumen),
// pero el server siempre redirige a /onboarding/welcome; el client-side router
// ajusta tras hidratar si hay progreso guardado.
export default function OnboardingRootPage() {
  redirect(ROUTES.onboarding.welcome());
}
