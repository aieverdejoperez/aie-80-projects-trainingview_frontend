import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Puente legacy sin slug: /season/programming/week/edit → /season/<seasonSlug>/programming/week/edit.
export const metadata = {
  title: 'Edición semanal · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.programming.week.edit()} />;
}
