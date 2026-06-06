import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

// Índice /monitoring (R018) — landing: redirige a la sección por defecto (dispositivos).
export const metadata = {
  title: 'Monitoring · TrainingView',
};

export default function Page() {
  redirect(ROUTES.app.monitoring.devices());
}
