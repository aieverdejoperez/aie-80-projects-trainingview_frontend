import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Reviews · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R040"
      title="Reviews"
      subtitle="Bidirectional reviews + dispute resolution."
      icon="review"
      phase="Fase 6"
      artifacts={[
        'PAGE-R040-Reviews',
      ]}
    />
  );
}
