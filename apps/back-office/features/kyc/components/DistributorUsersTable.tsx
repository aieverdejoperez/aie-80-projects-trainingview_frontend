'use client';

import { Button } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useInviteSingleUserMutation } from '../api/mutations/useInviteMutations';
import { useDistributorUsersQuery } from '../api/queries/useDistributorUsersQuery';

export function DistributorUsersTable({ distributorId }: { distributorId: string }) {
  const { data: users, isLoading, isError, error } = useDistributorUsersQuery(distributorId);
  const inviteSingleMutation = useInviteSingleUserMutation(distributorId);

  const handleInvite = async (userId: string) => {
    try {
      await inviteSingleMutation.mutateAsync(userId);
      alert('Invitación enviada correctamente.');
    } catch (e) {
      console.error(e);
      alert('Error al enviar la invitación.');
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        Cargando Usuarios...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-red-500">
        {error instanceof Error ? error.message : 'Error al cargar los usuarios del distribuidor.'}
      </div>
    );
  }

  if (!users || users.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-[color:var(--color-text-faint)]">
        No se han importado usuarios todavía.
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto" data-component-id="CMP-KYC-DistributorUsersTable">
      <table className="w-full text-[12.5px]">
        <thead className="sticky top-0 bg-[color:var(--color-surface-muted)]">
          <tr>
            <Th>Email</Th>
            <Th>ID Federado / Externo</Th>
            <Th>Hash de Licencia</Th>
            <Th>Estado Licencia</Th>
            <Th>Estado KYC</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr
              key={user.userId}
              className="border-t border-[color:var(--color-border-soft)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              <Td>
                <span className="font-medium text-[color:var(--color-text-strong)]">
                  {user.email}
                </span>
              </Td>
              <Td>{user.externalId}</Td>
              <Td>
                <span className="font-mono text-[11px]">{user.licenseHash}</span>
              </Td>
              <Td>
                <span
                  className={cn(
                    'inline-flex items-center rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest',
                    user.licenseStatus === 'Active'
                      ? 'bg-green-500/10 text-green-700'
                      : 'bg-gray-500/10 text-gray-700',
                  )}
                >
                  {user.licenseStatus}
                </span>
              </Td>
              <Td>
                <span
                  className={cn(
                    'inline-flex items-center rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest',
                    user.kycStatus === 'Validated'
                      ? 'bg-green-500/10 text-green-700'
                      : 'bg-yellow-500/10 text-yellow-700',
                  )}
                >
                  {user.kycStatus}
                </span>
              </Td>
              <Td className="text-right">
                <Button
                  variant="ghost"
                  className="h-7 px-2 text-[11px]"
                  onClick={() => handleInvite(user.userId)}
                  disabled={inviteSingleMutation.isPending}
                  eventId={'backoffice.kyc.users.invite_one'}
                >
                  Enviar Invitación
                </Button>
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'px-3 py-2 text-left font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]',
        className,
      )}
    >
      {children}
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={cn('px-3 py-2 text-[color:var(--color-text)]', className)}>{children}</td>;
}
