import { OrgTipoContainer } from '@/features/onboarding';

export const metadata = {
  title: 'Tipo de organización · TrainingView',
  description: 'Elige el tipo de organización para configurar tu cuenta de empresa.',
};

// PAGE-R006.C001-onboarding-org-tipo — paso 1 rama empresa.
export default function OnboardingOrgTipoPage() {
  return <OrgTipoContainer />;
}
