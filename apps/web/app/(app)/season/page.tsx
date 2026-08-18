import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';
import { AutoSkeleton } from '@/shared/ui';
import { Suspense } from 'react';

// Índice /season (legacy sin slug) — puente client: redirige a la sección por
// defecto (calendario) de la TEMPORADA ACTIVA (/season/<seasonSlug>/calendar).
// La activa vive en el store client, por eso no puede ser un redirect server.
export const metadata = {
  title: 'Planning · TrainingView',
};

export default function Page() {
  return (
    <Suspense fallback={<AutoSkeleton variant="calendar" className="min-h-[60vh]" />}>
      <SeasonPathRedirect to={ROUTES.app.season.bySeason.programming()} />
    </Suspense>
  );
}
