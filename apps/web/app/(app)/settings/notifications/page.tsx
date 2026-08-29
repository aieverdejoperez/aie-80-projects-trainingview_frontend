import { NotificationsContainer } from '@/features/account';
import { PushNotificationToggle } from '@/features/notifications/components/PushNotificationToggle';

export const metadata = {
  title: 'Notificaciones · TrainingView',
};

export default function Page() {
  return (
    <div className="flex flex-col gap-8">
      <PushNotificationToggle />
      <NotificationsContainer />
    </div>
  );
}
