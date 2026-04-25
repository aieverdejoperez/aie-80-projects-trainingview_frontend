import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Privacidad · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R048"
      title="Privacidad"
      subtitle="Visibility, RGPD export, delete account."
      icon="privacy"
      phase="Fase 5"
      artifacts={[
        'PAGE-R048-Privacy',
      ]}
    />
  );
}
