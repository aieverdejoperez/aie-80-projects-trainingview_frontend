import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Preferencias · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R052"
      title="Preferencias"
      subtitle="Idioma, tema, unidades (km/mi), zonas horarias."
      icon="sliders"
      phase="Fase 5"
      artifacts={[
        'PAGE-R052-Preferences',
      ]}
    />
  );
}
