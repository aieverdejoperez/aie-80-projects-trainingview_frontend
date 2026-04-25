import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Facturacion · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R032"
      title="Facturacion"
      subtitle="Stripe Connect + VeriFactu + invoices TV-YYYY-NNNN."
      icon="bill"
      phase="Fase 6"
      artifacts={[
        'PAGE-R032-Billing',
        'API-POST-stripe-checkout',
      ]}
    />
  );
}
