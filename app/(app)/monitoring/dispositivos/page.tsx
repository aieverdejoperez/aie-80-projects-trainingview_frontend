import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Dispositivos · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R021"
      title="Dispositivos"
      subtitle="Garmin, Strava, Polar, Wahoo, Apple Health (iOS)."
      icon="device"
      phase="Fase 5"
      artifacts={[
        'PAGE-R021-Devices',
        'API-POST-device-pair',
      ]}
    />
  );
}
