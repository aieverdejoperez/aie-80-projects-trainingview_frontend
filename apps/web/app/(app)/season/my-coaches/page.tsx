import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/my-coaches → /season/<seasonSlug>/my-coaches.
export const metadata = {
  title: 'Mis Coaches · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.myCoaches()} />;
}
