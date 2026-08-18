import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';
import { AutoSkeleton } from '@/shared/ui';
import { Suspense } from 'react';

// Puente sin slug: /season/plan → /season/<seasonSlug>/plan (temporada activa).
// Preserva el query string (p.ej. ?id= del detalle).
export const metadata = {
  title: 'Planificación · TrainingView',
};

export default function Page() {
  return (
    <Suspense fallback={<AutoSkeleton variant="calendar" className="min-h-[60vh]" />}>
      <SeasonPathRedirect to={ROUTES.app.season.bySeason.plan()} />
    </Suspense>
  );
}
