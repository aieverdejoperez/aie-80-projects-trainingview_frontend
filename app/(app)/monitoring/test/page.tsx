import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Test / Training · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R020"
      title="Test / Training"
      subtitle="Tests laboratorio: VO2max, FTP, lactato, escalonado."
      icon="test"
      phase="Fase 5"
      artifacts={[
        'PAGE-R020-Test',
      ]}
    />
  );
}
