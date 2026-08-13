import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

// PAGE-R029-business-hub — la entrada raíz del gestor de negocio redirige al
// Dashboard (sección por defecto). El "hub" visual es la navegación que envuelve
// las 6 pantallas anidadas (dashboard, clients, services, billing, reports, marketing).

export const metadata = {
  title: 'Gestor Negocio · TrainingView',
};

export default function Page() {
  redirect(ROUTES.app.business.dashboard());
}
