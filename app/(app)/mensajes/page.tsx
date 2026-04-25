import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Mensajes · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R010"
      title="Mensajes"
      subtitle="Chat 1:1 y grupos con tus coaches y equipos."
      icon="message"
      phase="Fase 5"
      artifacts={[
        'CMP-R010-MSG-Inbox',
        'CMP-R010-MSG-Thread',
        'API-GET-messages-list',
      ]}
    />
  );
}
