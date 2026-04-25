import { StubPage } from '@/components/dashboard/stub-page';

export const metadata = {
  title: 'Notificaciones · TrainingView',
};

export default function Page() {
  return (
    <StubPage
      frameId="R049"
      title="Notificaciones"
      subtitle="Email, push, SMS (Twilio 10/dia), WhatsApp."
      icon="bell"
      phase="Fase 5"
      artifacts={[
        'PAGE-R049-Notifs',
      ]}
    />
  );
}
