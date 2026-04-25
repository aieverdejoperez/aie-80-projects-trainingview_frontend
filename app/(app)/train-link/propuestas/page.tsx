import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Propuestas · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R037"
      title="Propuestas"
      subtitle="Kanban: borrador -> negociacion -> firma -> activo."
      icon="proposal"
      phase="Fase 6"
      artifacts={[
        'PAGE-R037-Proposals',
      ]}
    />
  );
}
