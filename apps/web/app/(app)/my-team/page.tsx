import { MyCoachesWithMessaging } from '@/components/coaches/my-coaches-with-messaging';
import { MyTeamContainer } from '@/features/planning/my-team';

export const metadata = {
  title: 'Mi Equipo y Coaches · TrainingView',
};

export default function Page() {
  return (
    <div className="-mx-4 -my-5 min-h-screen bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6">
      <div className="mx-auto max-w-[1600px] grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
        <div className="flex flex-col">
          <MyTeamContainer />
        </div>
        <div className="flex flex-col">
          <MyCoachesWithMessaging />
        </div>
      </div>
    </div>
  );
}
