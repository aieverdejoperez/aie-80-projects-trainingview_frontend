import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';
import { AutoSkeleton } from '@/shared/ui';
import { Suspense } from 'react';

// Puente legacy sin slug: /season/sessions/editor → /season/<seasonSlug>/sessions/editor.
export const metadata = {
  title: 'Editor sesión · SIKU · TrainingView',
};

export default function Page() {
  return (
    <Suspense fallback={<AutoSkeleton variant="calendar" className="min-h-[60vh]" />}>
      <SeasonPathRedirect to={ROUTES.app.season.bySeason.sessions.editor()} />
    </Suspense>
  );
}
