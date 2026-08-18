import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

// PAGE-R047-settings-hub — la entrada raíz redirige a Perfil (sección por defecto).
// El "hub" visual es el sidebar que SettingsShell renderiza alrededor.

export const metadata = {
  title: 'Configuración · TrainingView',
};

export default function Page() {
  redirect(ROUTES.app.settings.profile());
}
