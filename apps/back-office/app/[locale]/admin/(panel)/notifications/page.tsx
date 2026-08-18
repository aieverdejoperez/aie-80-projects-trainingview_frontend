'use client';

import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { redirect } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Redirección de compatibilidad de /es/admin/notifications -> /es/admin/email-communication
 */
export default function AdminNotificationsRedirectPage() {
  useEffect(() => {
    redirect(ADMIN_ROUTES.emailCommunication());
  }, []);

  return (
    <div className="flex h-32 items-center justify-center font-mono text-xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
      Redirigiendo a Comunicación por Email...
    </div>
  );
}
