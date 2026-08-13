import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/performance → /season/<seasonSlug>/performance.
export const metadata = {
  title: 'Performance · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.performance()} />;
}
