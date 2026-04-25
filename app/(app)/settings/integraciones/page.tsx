import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Integraciones · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R050"
      title="Integraciones"
      subtitle="Garmin, Strava, Polar, Wahoo, Apple Health, Google Calendar."
      icon="plug"
      phase="Fase 5"
      artifacts={[
        'PAGE-R050-Integrations',
      ]}
    />
  );
}
