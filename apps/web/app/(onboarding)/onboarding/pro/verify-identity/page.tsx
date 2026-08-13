import { ProVerifyIdentityContainer } from '@/features/onboarding';

export const metadata = {
  title: 'Verificación de identidad · Onboarding Coach · TrainingView',
  description: 'Sube tus documentos para la verificación KYC.',
};

// PAGE-R005.C004-onboarding-pro-verify-identity — Paso 4 (KYC upload).
export default function OnboardingProVerifyIdentityPage() {
  return <ProVerifyIdentityContainer />;
}
