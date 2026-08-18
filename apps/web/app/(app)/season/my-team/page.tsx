import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';
import { AutoSkeleton } from '@/shared/ui';
import { Suspense } from 'react';

// Puente legacy sin slug: /season/my-team → /season/<seasonSlug>/my-team.
export const metadata = {
  title: 'Mi Equipo · TrainingView',
};

export default function Page() {
  return (
    <Suspense fallback={<AutoSkeleton variant="calendar" className="min-h-[60vh]" />}>
      <SeasonPathRedirect to={ROUTES.app.season.bySeason.myTeam()} />
    </Suspense>
  );
}
