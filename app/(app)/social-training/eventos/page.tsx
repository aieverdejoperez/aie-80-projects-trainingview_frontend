import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Eventos · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R026"
      title="Eventos"
      subtitle="Carreras, gran fondos, triatlones cercanos."
      icon="event"
      phase="Fase 5"
      artifacts={[
        'PAGE-R026-Events',
      ]}
    />
  );
}
