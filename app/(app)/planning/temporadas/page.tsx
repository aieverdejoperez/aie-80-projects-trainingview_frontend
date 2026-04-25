import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Temporadas · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R013"
      title="Temporadas"
      subtitle="Periodización macrociclo + mesociclos + microciclos."
      icon="seasons"
      phase="Fase 4"
      artifacts={[
        'PAGE-R013-Seasons',
        'CMP-R013-MACRO-Timeline',
      ]}
    />
  );
}
