import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/programming/week/view → /season/<seasonSlug>/programming/week/view.
export const metadata = {
  title: 'Vista semanal · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.programming.week.view()} />;
}
