import { AdminShell } from '@/components/admin/admin-shell';
import type { ReactNode } from 'react';

// Layout del PANEL autenticado. La sidebar + header (AdminShell) viven SOLO aquí.
// Las pantallas públicas de acceso (login / 2FA / recovery / locked / forbidden)
// están FUERA de este route group → NO heredan el shell ni cargan el nav.
// Seguridad: el login no expone el menú ni la estructura admin a no-autenticados.
// El título de cada sección lo deriva AdminShell del item de nav activo (usePathname).
export default function PanelLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
