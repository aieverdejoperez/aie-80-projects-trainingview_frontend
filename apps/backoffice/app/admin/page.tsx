import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { redirect } from 'next/navigation';

// /admin → redirect a /admin/login. El dashboard solo se alcanza tras validar acceso.
export default function AdminRoot() {
  redirect(ADMIN_ROUTES.login());
}
