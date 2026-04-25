import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Config · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R041"
      title="Config"
      subtitle="Tarifas, disponibilidad, payment methods."
      icon="cog"
      phase="Fase 6"
      artifacts={[
        'PAGE-R041-TLConfig',
      ]}
    />
  );
}
