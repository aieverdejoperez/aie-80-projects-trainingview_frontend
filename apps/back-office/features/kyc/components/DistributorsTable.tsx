'use client';

import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { Button } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useDistributorsQuery } from '../api/queries/useDistributorsQuery';

export function DistributorsTable() {
  const { data: distributors, isLoading, isError, error } = useDistributorsQuery();

  if (isLoading) {
    return (
      <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        Cargando Distribuidores...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-red-500">
        {error instanceof Error ? error.message : 'Error al cargar la lista de distribuidores.'}
      </div>
    );
  }

  if (!distributors || distributors.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-[color:var(--color-text-faint)]">
        No hay distribuidores registrados aún.
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto" data-component-id="CMP-KYC-DistributorsTable">
      <table className="w-full text-[12.5px]">
        <thead className="sticky top-0 bg-[color:var(--color-surface-muted)]">
          <tr>
            <Th>Nombre / ESAL</Th>
            <Th>Email de contacto</Th>
            <Th className="text-right">Licencias Concedidas</Th>
            <Th className="text-right">Licencias Usadas</Th>
            <Th className="text-right">Disponibles</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {distributors.map((distributor) => {
            const disponibles =
              distributor.totalLicensesGranted - distributor.totalLicensesAssigned;
            return (
              <tr
                key={distributor.id}
                className="border-t border-[color:var(--color-border-soft)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
              >
                <Td>
                  <span className="font-medium text-[color:var(--color-text-strong)]">
                    {distributor.name}
                  </span>
                </Td>
                <Td>{distributor.contactEmail}</Td>
                <Td className="text-right">
                  <span className="font-mono text-[13px]">{distributor.totalLicensesGranted}</span>
                </Td>
                <Td className="text-right">
                  <span className="font-mono text-[13px]">{distributor.totalLicensesAssigned}</span>
                </Td>
                <Td className="text-right">
                  <span
                    className={cn(
                      'font-mono text-[13px] font-bold',
                      disponibles === 0 ? 'text-red-500' : 'text-green-600',
                    )}
                  >
                    {disponibles}
                  </span>
                </Td>
                <Td className="text-right">
                  <Button
                    variant="ghost"
                    className="h-7 px-2 text-[11px]"
                    onClick={() => {
                      window.location.href = `${ADMIN_ROUTES.verification.kyb()}/${distributor.id}`;
                    }}
                    eventId={'backoffice.kyc.distributor.open'}
                  >
                    Ver detalle
                  </Button>
                </Td>
              </tr>
            );
          })}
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
