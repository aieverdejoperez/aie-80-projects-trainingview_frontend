import { redirect } from 'next/navigation';

// /admin → redirect a /admin/dashboard (cuando hay sesión) o /admin/login (middleware lo gestiona).
export default function AdminRoot() {
  redirect('/admin/dashboard');
}
