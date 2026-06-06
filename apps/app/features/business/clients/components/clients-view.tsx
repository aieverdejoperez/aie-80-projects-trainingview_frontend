// figma-frame: R030
// clients-view.tsx — visual PURO de business/clients. Recibe ClientsViewProps;
// NO importa api/ (B8, solo type-only del contrato). v0 estructura-antes-de-mockup:
// el rol de diseño (Laurent) refina contra el contrato estable.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { BusinessClient, ClientStatus } from '../api/contracts/business-clients.contract';
import type { ClientsViewProps } from './clients-view-props';

const STATUS_LABEL: Record<ClientStatus, string> = {
  active: 'Activo',
  paused: 'En pausa',
  lead: 'Lead',
};

const STATUS_TONE: Record<ClientStatus, 'success' | 'neutral' | 'primary'> = {
  active: 'success',
  paused: 'neutral',
  lead: 'primary',
};

/** Iniciales del nombre para el avatar de respaldo. */
function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function ClientsView({ clients, loading, error, onOpen }: ClientsViewProps) {
  return (
    <div
      data-page-id="PAGE-R030-business-clients"
      data-figma-frame="R030"
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Negocio
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
            R030
          </span>
        </div>
        <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          Clientes
        </h2>
        <p className="text-[14px] text-[color:var(--color-text-muted)]">
          Tu cartera de atletas: estado comercial y plan contratado.
        </p>
      </header>

      {loading ? (
        <ClientsSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          No se pudieron cargar los clientes. Reintenta en unos segundos.
        </div>
      ) : clients.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          Aún no tienes clientes en tu cartera.
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {clients.map((client) => (
            <li key={client.id}>
              <ClientRow client={client} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ClientRow({
  client,
  onOpen,
}: {
  client: BusinessClient;
  onOpen: (client: BusinessClient) => void;
}) {
  return (
    <Card>
      <CardBody className="flex items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[13px] font-semibold text-[color:var(--color-primary)]">
          {initials(client.name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[14.5px] font-semibold text-[color:var(--color-text)]">
              {client.name}
            </span>
            <Pill tone={STATUS_TONE[client.status]} variant="outline">
              {STATUS_LABEL[client.status]}
            </Pill>
          </div>
          <div className="mt-0.5 truncate text-[12.5px] text-[color:var(--color-text-muted)]">
            {client.email}
            {client.plan ? ` · ${client.plan}` : ''}
          </div>
        </div>
        <Button
          eventId="business.clients.open"
          eventProps={{ status: client.status }}
          variant="secondary"
          size="sm"
          onClick={() => onOpen(client)}
        >
          Abrir
        </Button>
      </CardBody>
    </Card>
  );
}

function ClientsSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {[0, 1, 2, 3, 4].map((i) => (
        <li
          key={i}
          className="h-[76px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
