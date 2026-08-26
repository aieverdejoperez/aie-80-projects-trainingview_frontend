'use client';

import { cn } from '@shared/utils/cn';
import { useKycUsersQuery } from '../api/queries/useKycUsersQuery';

export function KycUsersTable() {
  const { data: users, isLoading, isError, error } = useKycUsersQuery();

  if (isLoading) {
    return (
      <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        Cargando Usuarios KYC...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-red-500">
        {error instanceof Error ? error.message : 'Error al cargar la lista de usuarios KYC.'}
      </div>
    );
  }

  if (!users || users.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        No hay usuarios en la plataforma.
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[color:var(--color-border)] text-[color:var(--color-text-muted)]">
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">DNI / External ID</th>
              <th className="px-4 py-3 font-medium">Roles</th>
              <th className="px-4 py-3 font-medium">Estado KYC</th>
              <th className="px-4 py-3 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr
                key={user.userId}
                className="border-b border-[color:var(--color-border)] last:border-0 hover:bg-[color:var(--color-bg-hover)]"
              >
                <td className="px-4 py-3">
                  <div className="font-medium text-[color:var(--color-text)]">{user.username}</div>
                </td>
                <td className="px-4 py-3 text-[color:var(--color-text-muted)]">{user.email}</td>
                <td className="px-4 py-3 text-[color:var(--color-text-muted)]">
                  {user.externalId || 'No especificado'}
                </td>
                <td className="px-4 py-3 text-[color:var(--color-text-muted)]">
                  {user.assignments.map((a) => a.roleCode).join(', ') || '-'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        'h-2 w-2 rounded-full',
                        user.kycStatus === 'validated' || user.kycStatus === 'Validated'
                          ? 'bg-green-500'
                          : user.kycStatus === 'registerednotvalidated' ||
                              user.kycStatus === 'RegisteredNotValidated'
                            ? 'bg-yellow-500'
                            : 'bg-[color:var(--color-border-strong)]',
                      )}
                    />
                    <span className="text-sm text-[color:var(--color-text-muted)]">
                      {user.kycStatus}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]"
                  >
                    Revisar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
