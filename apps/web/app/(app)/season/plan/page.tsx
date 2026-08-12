import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente sin slug: /season/plan → /season/<seasonSlug>/plan (temporada activa).
// Preserva el query string (p.ej. ?id= del detalle).
export const metadata = {
  title: 'Planificación · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.plan()} />;
}
