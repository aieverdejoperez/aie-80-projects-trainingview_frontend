import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Contratos · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R038"
      title="Contratos"
      subtitle="Contratos TL-YYYY-NNNN + cool-off + desintermediation regex."
      icon="contract"
      phase="Fase 6"
      artifacts={[
        'PAGE-R038-Contracts',
      ]}
    />
  );
}
