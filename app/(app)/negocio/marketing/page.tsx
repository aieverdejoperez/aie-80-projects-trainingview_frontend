import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Marketing · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R035"
      title="Marketing"
      subtitle="Campanas, leads, conversion funnels."
      icon="marketing"
      phase="Post-MVP"
      artifacts={[
        'PAGE-R035-Marketing',
      ]}
    />
  );
}
