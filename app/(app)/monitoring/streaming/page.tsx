import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Streaming · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R022"
      title="Streaming"
      subtitle="Live tracking + comentarios coach en sesion."
      icon="stream"
      phase="Fase 6"
      artifacts={[
        'PAGE-R022-Streaming',
        'CMP-R022-STREAM-WS',
        'API-WS-streaming-live',
      ]}
    />
  );
}
