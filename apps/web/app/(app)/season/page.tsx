import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Índice /season (legacy sin slug) — puente client: redirige a la sección por
// defecto (calendario) de la TEMPORADA ACTIVA (/season/<seasonSlug>/calendar).
// La activa vive en el store client, por eso no puede ser un redirect server.
export const metadata = {
  title: 'Planning · TrainingView',
};

export default function Page() {
  return <SeasonPathRedirect to={ROUTES.app.season.bySeason.programming()} />;
}
