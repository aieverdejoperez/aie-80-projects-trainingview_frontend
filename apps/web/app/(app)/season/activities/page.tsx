import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/activities → /season/<seasonSlug>/activities.
export const metadata = {
  title: 'Catálogo de actividades · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.activities()} />;
}
