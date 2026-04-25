import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Indoor · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R019"
      title="Indoor"
      subtitle="Trainer, cinta, Concept2, ergometros."
      icon="indoor"
      phase="Fase 5"
      artifacts={[
        'PAGE-R019-Indoor',
      ]}
    />
  );
}
