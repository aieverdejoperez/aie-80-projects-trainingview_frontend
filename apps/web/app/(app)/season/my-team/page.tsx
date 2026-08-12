import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/my-team → /season/<seasonSlug>/my-team.
export const metadata = {
  title: 'Mi Equipo · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.myTeam()} />;
}
