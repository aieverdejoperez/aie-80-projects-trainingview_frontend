'use client';

import { useInviteUsersMutation } from '@/features/kyc/api/mutations/useInviteMutations';
import { CsvUploader } from '@/features/kyc/components/CsvUploader';
import { DistributorUsersTable } from '@/features/kyc/components/DistributorUsersTable';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useAdminSessionStore } from '@/lib/admin/session-store';
import { Button } from '@shared/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

export default function KycDistributorDetailPage() {
  const params = useParams();
  const distributorId = params.distributorId as string;
  const user = useAdminSessionStore((s) => s.user);

  const inviteAllMutation = useInviteUsersMutation(distributorId);

  const handleInviteAll = async () => {
    if (
      confirm(
        '¿Estás seguro de que quieres enviar la invitación de licencia a TODOS los usuarios vinculados?',
      )
    ) {
      try {
        await inviteAllMutation.mutateAsync();
        alert('¡Invitaciones enviadas correctamente!');
      } catch (e) {
        console.error(e);
        alert('Ocurrió un error enviando las invitaciones.');
      }
    }
  };

  if (!user) return null;
  const isPlatformAdmin = (user.role as string) !== 'distributor';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        {isPlatformAdmin && (
          <div>
            <Link
              href={ADMIN_ROUTES.verification.kyb()}
              className="flex items-center gap-1 text-sm font-medium text-[color:var(--color-primary)] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> Volver a Distribuidores
            </Link>
          </div>
        )}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[color:var(--color-text-strong)]">
              Detalle del Distribuidor
            </h1>
            <p className="mt-1 text-sm text-[color:var(--color-text-faint)]">
              Gestiona los deportistas y sus licencias asignadas.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              onClick={handleInviteAll}
              disabled={inviteAllMutation.isPending}
              eventId={'backoffice.kyc.users.invite_all'}
            >
              {inviteAllMutation.isPending ? 'Enviando...' : 'Enviar invitaciones a Todos'}
            </Button>
            <CsvUploader distributorId={distributorId} />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-sm">
        <DistributorUsersTable distributorId={distributorId} />
      </div>
    </div>
  );
}
