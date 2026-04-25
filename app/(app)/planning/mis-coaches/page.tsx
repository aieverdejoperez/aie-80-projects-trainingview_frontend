import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Mis Coaches · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R014"
      title="Mis Coaches"
      subtitle="Coaches activos, pasados, propuestas pendientes."
      icon="coach"
      phase="Fase 4"
      artifacts={[
        'PAGE-R014-MyCoaches',
        'CMP-R014-COACH-Card',
      ]}
    />
  );
}
