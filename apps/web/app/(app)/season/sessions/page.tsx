import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/sessions → /season/<seasonSlug>/sessions.
export const metadata = {
  title: 'Sesiones · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.sessions()} />;
}
