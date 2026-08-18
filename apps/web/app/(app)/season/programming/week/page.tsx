import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/programming/week → /season/<seasonSlug>/programming/week.
export const metadata = {
  title: 'Programación semanal · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.programming.week()} />;
}
