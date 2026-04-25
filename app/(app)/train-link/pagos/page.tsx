import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Pagos · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R039"
      title="Pagos"
      subtitle="Stripe Connect + holdback 60d + payout >=50EUR."
      icon="pay"
      phase="Fase 6"
      artifacts={[
        'PAGE-R039-Payments',
      ]}
    />
  );
}
