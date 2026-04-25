import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Biblioteca · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R017"
      title="Biblioteca"
      subtitle="Ejercicios, plantillas, colecciones, favoritos."
      icon="library"
      phase="Fase 4"
      artifacts={[
        'PAGE-R017-Library',
        'CMP-R017-LIB-ExerciseCard',
      ]}
    />
  );
}
