import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';
import { AutoSkeleton } from '@/shared/ui';
import { Suspense } from 'react';

// Puente legacy sin slug: /season/performance → /season/<seasonSlug>/performance.
export const metadata = {
  title: 'Performance · TrainingView',
};

export default function Page() {
  return (
    <Suspense fallback={<AutoSkeleton variant="calendar" className="min-h-[60vh]" />}>
      <SeasonPathRedirect to={ROUTES.app.season.bySeason.performance()} />
    </Suspense>
  );
}
