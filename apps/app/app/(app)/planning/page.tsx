import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

// Índice /planning (R011) — landing: redirige a la sección por defecto (calendario).
export const metadata = {
  title: 'Planning · TrainingView',
};

export default function Page() {
  redirect(ROUTES.app.planning.calendar());
}
