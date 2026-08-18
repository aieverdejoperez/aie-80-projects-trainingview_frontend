import { ADMIN_PREFIX } from '@/lib/admin/routes';
import { redirect } from 'next/navigation';

// Raíz `/` → locale por defecto (`/es`). En la práctica el middleware ya
// redirige `/` → `/es` antes de llegar aquí; esto es la red de seguridad si
// alguna ruta evita el middleware (p.ej. prerender estático).
export default function BackofficeIndexPage() {
  redirect(ADMIN_PREFIX);
}
