import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Servicios · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R031"
      title="Servicios"
      subtitle="Catalogo de servicios + pricing tiers."
      icon="service"
      phase="Fase 6"
      artifacts={[
        'PAGE-R031-Services',
      ]}
    />
  );
}
