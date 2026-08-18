import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { redirect } from 'next/navigation';

// `/es` → dashboard. El middleware ya resuelve la raíz del locale a dashboard
// (con sesión) o login (sin sesión) antes de llegar aquí; esta página es la red
// de seguridad para cualquier acceso que evite el middleware.
export default function LocaleRoot() {
  redirect(ADMIN_ROUTES.dashboard());
}
