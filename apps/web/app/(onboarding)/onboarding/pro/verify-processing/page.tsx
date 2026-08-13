import { ProVerifyProcessingContainer } from '@/features/onboarding';

export const metadata = {
  title: 'Verificación en proceso · Onboarding Coach · TrainingView',
  description: 'Stripe Identity está revisando tus documentos.',
};

// PAGE-R005.C005-onboarding-pro-verify-processing — Paso 5 (KYC processing).
export default function OnboardingProVerifyProcessingPage() {
  return <ProVerifyProcessingContainer />;
}
