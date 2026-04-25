import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Sesiones · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R012"
      title="Sesiones"
      subtitle="Editor de sesiones, plantillas, biblioteca propia."
      icon="session"
      phase="Fase 4"
      artifacts={[
        'PAGE-R012-Sessions',
        'CMP-R012-EDITOR-Pane',
        'CMP-R012-ZONE-DistBar',
      ]}
    />
  );
}
