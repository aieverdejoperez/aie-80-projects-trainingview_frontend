import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Outdoor · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R018"
      title="Outdoor"
      subtitle="GPS, mapas, pace/power/HR en tiempo real."
      icon="outdoor"
      phase="Fase 5"
      artifacts={[
        'PAGE-R018-Outdoor',
        'CMP-R018-MAP-Live',
      ]}
    />
  );
}
