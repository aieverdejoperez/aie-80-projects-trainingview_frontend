'use client';

import { CreateDistributorDrawer } from '@/features/kyc/components/CreateDistributorDrawer';
import { DistributorsTable } from '@/features/kyc/components/DistributorsTable';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function KycPage() {
  const user = useAdminSessionStore((s) => s.user);
  const router = useRouter();

  useEffect(() => {
    if ((user?.role as string) === 'distributor') {
      // Si es un distribuidor, redirigirlo a su propia vista detalle
      router.replace(`${ADMIN_ROUTES.verification.kyb()}/${user?.id}`);
    }
  }, [user, router]);

  if (!user || (user.role as string) === 'distributor') {
    return null; // Evitar flash de UI o mostrar loader mientras redirige
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[color:var(--color-text-strong)]">
            Gestión KYC y Licencias
          </h1>
          <p className="mt-1 text-sm text-[color:var(--color-text-faint)]">
            Administración de fundaciones, ESALs y control de licencias atribuidas.
          </p>
        </div>
        <CreateDistributorDrawer />
      </div>

      <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-sm">
        <DistributorsTable />
      </div>
    </div>
  );
}
