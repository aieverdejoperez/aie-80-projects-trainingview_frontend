import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Network · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R036"
      title="Network"
      subtitle="Coaches certificados + filtros (deporte, idioma, precio)."
      icon="network"
      phase="Fase 6"
      artifacts={[
        'PAGE-R036-Network',
      ]}
    />
  );
}
