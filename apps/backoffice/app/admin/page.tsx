import { redirect } from 'next/navigation';

// /admin → redirect a /admin/login. El dashboard solo se alcanza tras validar acceso.
export default function AdminRoot() {
  redirect('/admin/login');
}
