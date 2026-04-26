import { StepBienvenida } from '@/components/onboarding/step-bienvenida';

export const metadata = {
  title: 'Bienvenida · TrainingView',
  description: 'Configura tu perfil deportivo TrainingView en 6 pasos.',
};

// PAGE-R004.C001-onboarding-bienvenida — Step 1 wizard atleta. CTA inicia setup.
export default function OnboardingBienvenidaPage() {
  return <StepBienvenida />;
}
