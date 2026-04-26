import { StepPreferencias } from '@/components/onboarding/step-preferencias';

export const metadata = {
  title: 'Preferencias · Onboarding · TrainingView',
};

// PAGE-R004.C050-onboarding-preferencias — Step 6 (final · opcional). Frecuencia + horarios
// + integraciones + salud + SIKU tono. Al "Finalizar" → POST /onboarding/complete → /inicio.
export default function OnboardingPreferenciasPage() {
  return <StepPreferencias />;
}
