import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Performance · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R016"
      title="Performance"
      subtitle="CTL, ATL, TSB, ACWR, PRs por deporte."
      icon="perf"
      phase="Fase 5"
      artifacts={[
        'PAGE-R016-Performance',
        'CMP-R016-CHART-CTL',
        'API-GET-performance-metrics',
      ]}
    />
  );
}
