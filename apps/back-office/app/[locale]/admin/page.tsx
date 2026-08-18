import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { redirect } from 'next/navigation';

// `/es/admin` → dashboard. El middleware ya resuelve la raíz del panel a
// dashboard antes de llegar aquí; esta página es la red de seguridad para
// cualquier acceso que evite el middleware.
export default function AdminRoot() {
  redirect(ADMIN_ROUTES.dashboard());
}
