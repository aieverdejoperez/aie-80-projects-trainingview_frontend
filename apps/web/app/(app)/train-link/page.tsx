import { ROUTES } from '@/lib/routes/gen';
import { redirect } from 'next/navigation';

// PAGE-R036-train-link — la entrada raíz redirige a Red de coaches (sección por
// defecto). El "hub" visual es el sidebar que el layout renderiza alrededor.

export const metadata = {
  title: 'Train-Link · TrainingView',
};

export default function Page() {
  redirect(ROUTES.app.trainLink.network());
}
