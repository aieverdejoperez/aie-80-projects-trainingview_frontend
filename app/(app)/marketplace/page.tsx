import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Marketplace · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R042"
      title="Marketplace"
      subtitle="Productos, eventos, empleo, cursos."
      icon="bag"
      phase="Fase 6"
      artifacts={[
        'PAGE-R042-Products',
        'PAGE-R043-Events',
        'PAGE-R044-Jobs',
        'PAGE-R045-Courses',
      ]}
    />
  );
}
