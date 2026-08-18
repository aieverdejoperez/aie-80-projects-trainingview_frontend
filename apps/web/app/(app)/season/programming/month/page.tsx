import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/programming/month → /season/<seasonSlug>/programming/month.
export const metadata = {
  title: 'Programación mensual · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.programming.month()} />;
}
