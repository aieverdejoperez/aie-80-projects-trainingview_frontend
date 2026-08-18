import { ProServicesContainer } from '@/features/onboarding';

export const metadata = {
  title: 'Servicios y precios · Onboarding Coach · TrainingView',
  description: 'Define qué ofreces y a qué precio con Stripe Connect.',
};

// PAGE-R005.C007-onboarding-pro-services — Paso 6 (servicios + precios).
export default function OnboardingProServicesPage() {
  return <ProServicesContainer />;
}
