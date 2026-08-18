import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

// PAGE-R023 — la entrada raíz de Social Training redirige a Grupos (sección por
// defecto). El "hub" visual son las sub-pantallas anidadas (grupos, retos, rutas,
// eventos, gamificación), siguiendo el patrón de settings/page.tsx.

export const metadata = {
  title: 'Social Training · TrainingView',
};

export default function Page() {
  redirect(ROUTES.app.socialTraining.groups());
}
