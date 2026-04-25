import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Rutas · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R025"
      title="Rutas"
      subtitle="Rutas compartidas + heatmap + segmentos."
      icon="route"
      phase="Fase 5"
      artifacts={[
        'PAGE-R025-Routes',
      ]}
    />
  );
}
