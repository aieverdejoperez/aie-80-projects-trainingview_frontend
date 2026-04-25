import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Feed Social · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R009"
      title="Feed Social"
      subtitle="Tu timeline de actividad. Sigue a atletas, comparte sesiones, reacciona a logros."
      icon="users"
      phase="Fase 5"
      artifacts={[
        'CMP-R009-FEED-Timeline',
        'CMP-R009-FEED-PostCard',
        'API-GET-feed-timeline',
      ]}
    />
  );
}
