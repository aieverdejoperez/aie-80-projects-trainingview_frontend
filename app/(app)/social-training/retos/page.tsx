import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Retos · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R024"
      title="Retos"
      subtitle="Challenges semanales/mensuales con XP + badges."
      icon="trophy"
      phase="Fase 5"
      artifacts={[
        'PAGE-R024-Challenges',
        'CMP-R024-CHAL-Card',
      ]}
    />
  );
}
