import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/seasons → /season/<seasonSlug>/plan (el
// segmento pasó de `seasons` a `plan` — doctrina Temporada≠Planificación).
// Preserva el query string (p.ej. ?id= del detalle de temporada).
export const metadata = {
  title: 'Planificación · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.plan()} />;
}
