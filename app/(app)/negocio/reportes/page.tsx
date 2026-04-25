import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Reportes · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R034"
      title="Reportes"
      subtitle="Analytics + exports CSV/PDF."
      icon="report"
      phase="Fase 6"
      artifacts={[
        'PAGE-R034-Reports',
      ]}
    />
  );
}
