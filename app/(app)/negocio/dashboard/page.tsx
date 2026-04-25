import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Dashboard Negocio · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R029"
      title="Dashboard Negocio"
      subtitle="KPIs MRR, churn, retencion, NPS."
      icon="dashboard"
      phase="Fase 6"
      artifacts={[
        'PAGE-R029-BizDashboard',
      ]}
    />
  );
}
