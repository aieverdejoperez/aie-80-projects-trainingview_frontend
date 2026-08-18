import { SeasonPathRedirect } from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';

// Catch-all para /season/programming y TODAS sus sub-rutas sin slug.
//
// Cualquier ruta bajo /season/programming/* (sin [seasonSlug]) redirige a
// /season/<temporadaActiva>/programming/*. Si no existe ninguna temporada,
// SeasonPathRedirect muestra SeasonEmptyState (que auto-crea una).
//
// Usa [[...path]] (optional catch-all) para cubrir tanto la raíz
// (/season/programming) como cualquier profundidad (/season/programming/week/edit).
// Esto hace innecesario crear un page.tsx por cada sub-ruta nueva.

export const metadata = {
  title: 'Programación · TrainingView',
};

export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path } = await params;
  const base = ROUTES.app.season.bySeason.programming();
  const suffix = path?.length ? `/${path.join('/')}` : '';
  return <SeasonPathRedirect to={`${base}${suffix}`} />;
}
