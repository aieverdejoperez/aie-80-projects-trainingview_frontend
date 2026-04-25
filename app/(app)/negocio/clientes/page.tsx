import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Clientes · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R030"
      title="Clientes"
      subtitle="CRM coach: atletas activos, plan progress."
      icon="client"
      phase="Fase 6"
      artifacts={[
        'PAGE-R030-Clients',
      ]}
    />
  );
}
