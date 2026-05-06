import type { ReactNode } from 'react';

// Admin route group layout — wraps todas las rutas /admin/*.
// El AdminShell se aplica selectivamente desde cada page.tsx (login NO necesita shell).
// Esto evita anidar el shell en login/2fa/recovery donde no aplica.

export default function AdminAuthLayout({ children }: { children: ReactNode }) {
  return children;
}
