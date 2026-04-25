import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Grupos · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R023"
      title="Grupos"
      subtitle="Comunidades por deporte/ciudad/equipo."
      icon="group"
      phase="Fase 5"
      artifacts={[
        'PAGE-R023-Groups',
      ]}
    />
  );
}
