import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Suscripcion · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R051"
      title="Suscripcion"
      subtitle="Plan actual, upgrade/downgrade, billing history (TV-YYYY-NNNN)."
      icon="star"
      phase="Fase 5"
      artifacts={[
        'PAGE-R051-Subscription',
      ]}
    />
  );
}
