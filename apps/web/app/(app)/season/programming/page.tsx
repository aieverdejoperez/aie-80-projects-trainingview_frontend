import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/calendar → /season/<seasonSlug>/calendar de
// la temporada activa (compatibilidad de deep-links antiguos).
export const metadata = {
  title: 'Programación · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.programming()} />;
}
