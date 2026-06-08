'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import { ADMIN_PUBLIC_PATHS } from '@/lib/admin/routes';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

// Layout PERSISTENTE del backoffice. La sidebar + el top-header viven aquí (no por
// página), así no se recargan al navegar entre secciones: solo el área de contenido
// (children) se reemplaza. Mientras el contenido compone, `app/admin/loading.tsx`
// muestra el skeleton del área interior y el shell permanece visible.
//
// Las pantallas de acceso (login / 2FA / recovery / locked) y el redirect `/admin`
// son full-screen y NO deben llevar el shell: se renderizan tal cual.

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  // /admin (redirect) y las rutas públicas de acceso van sin shell.
  const bare = pathname === '/admin' || ADMIN_PUBLIC_PATHS.includes(pathname);

  if (bare) return <>{children}</>;

  return <AdminShell>{children}</AdminShell>;
}
