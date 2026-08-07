'use client';

// figma-frame: /business/clients
// clients-view.tsx — visual PURO de business/clients. Recibe ClientsViewProps;
// NO importa api/ (B8, solo type-only del contrato).
//
// Qué estaba mal:
//
// · LAS FILAS SALÍAN CENTRADAS Y APILADAS. El view pasaba `className="flex items-center"`
//   a `CardBody`, que ya trae `flex flex-col`; `cn()` no lo quitaba (nadie pasaba
//   `flex-row`), así que el avatar, el nombre y el botón caían uno debajo de otro y
//   centrados. Cada cliente ocupaba una tarjeta de ancho completo: cinco clientes llenaban
//   la pantalla entera y no se podía comparar la cartera de un vistazo.
// · Ahora es una TABLA densa: en el mismo alto entran veinte clientes y las columnas se
//   pueden barrer en vertical, que es para lo que sirve una cartera.
// · Cabecera con el reparto real de la cartera (activos / en pausa / leads), que es la
//   pregunta que se hace al abrir esta pantalla.
//
// Color: chapas NEUTRAS con un punto de estado de 6 px. Nada de píldoras teñidas enteras.

import { BUSINESS_DICTIONARIES, type BusinessDict } from '@/lib/i18n/dictionaries/business';
import { useDict } from '@/lib/i18n/provider';
import type { BusinessClient, ClientStatus } from '../api/contracts/business-clients.contract';
import type { ClientsViewProps } from './clients-view-props';

type ClientsDict = BusinessDict['clients'];

/** El punto de estado: verde activo, ámbar en pausa, onyx un lead (aún no es cliente). */
const STATUS_DOT: Record<ClientStatus, string> = {
  active: 'var(--color-success)',
  paused: 'var(--color-warn)',
  lead: 'var(--color-label)',
};

function statusLabel(status: ClientStatus, t: ClientsDict): string {
  if (status === 'paused') return t.status_paused;
  if (status === 'lead') return t.status_lead;
  return t.status_active;
}

/** Iniciales del nombre para el avatar de respaldo. */
function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { month: 'short', year: 'numeric' });
}

export function ClientsView({ clients, loading, error, onOpen }: ClientsViewProps) {
  const t = useDict(BUSINESS_DICTIONARIES).clients;

  const counts = clients.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div
      data-page-id="PAGE-R030-business-clients"
      data-figma-frame="R030"
      className="flex flex-col gap-5"
    >
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            {t.title}
          </h2>
          <p className="text-sm text-[color:var(--color-text-muted)]">{t.subtitle}</p>
        </div>
        {clients.length > 0 && (
          <div className="flex items-center gap-4 text-xs text-[color:var(--color-text-muted)]">
            <Count value={counts.active ?? 0} label={t.summary_active} dot={STATUS_DOT.active} />
            <Count value={counts.paused ?? 0} label={t.summary_paused} dot={STATUS_DOT.paused} />
            <Count value={counts.lead ?? 0} label={t.summary_leads} dot={STATUS_DOT.lead} />
          </div>
        )}
      </header>

      {loading ? (
        <ClientsSkeleton />
      ) : error ? (
        <Notice>{t.error}</Notice>
      ) : clients.length === 0 ? (
        <Notice>{t.empty}</Notice>
      ) : (
        <div className="overflow-hidden rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[color:var(--color-border)] font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-[color:var(--color-label)]">
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    {t.col_client}
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    {t.col_plan}
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    {t.col_status}
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    {t.col_since}
                  </th>
                  <th scope="col" className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {clients.map((client) => (
                  <ClientRow key={client.id} client={client} t={t} onOpen={onOpen} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function Count({ value, label, dot }: { value: number; label: string; dot: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: dot }} />
      <strong className="font-extrabold text-[color:var(--color-text-strong)]">{value}</strong>
      {label}
    </span>
  );
}

function ClientRow({
  client,
  t,
  onOpen,
}: {
  client: BusinessClient;
  t: ClientsDict;
  onOpen: (client: BusinessClient) => void;
}) {
  return (
    <tr className="border-b border-[color:var(--color-border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--color-surface-inset)]">
      <td className="px-4 py-2.5">
        <span className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-2xs font-bold text-[color:var(--color-surface)]">
            {initials(client.name)}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[13px] font-bold leading-tight text-[color:var(--color-text-strong)]">
              {client.name}
            </span>
            <span className="truncate text-xs text-[color:var(--color-text-muted)]">
              {client.email}
            </span>
          </span>
        </span>
      </td>
      <td className="px-4 py-2.5 text-xs text-[color:var(--color-text-muted)]">
        {client.plan ?? t.no_plan}
      </td>
      <td className="px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)]">
          <span
            aria-hidden
            className="size-1.5 rounded-full"
            style={{ background: STATUS_DOT[client.status] }}
          />
          {statusLabel(client.status, t)}
        </span>
      </td>
      <td className="px-4 py-2.5 text-xs text-[color:var(--color-text-muted)]">
        {formatDate(client.joinedAtUtc)}
      </td>
      <td className="px-4 py-2.5 text-right">
        <button
          type="button"
          data-event-id="business.clients.open"
          onClick={() => onOpen(client)}
          className="rounded-full border border-[color:var(--color-border)] px-3.5 py-1.5 text-xs font-bold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
        >
          {t.open}
        </button>
      </td>
    </tr>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function ClientsSkeleton() {
  return (
    <div className="flex flex-col gap-px overflow-hidden rounded-[16px] border border-[color:var(--color-border)]">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-[52px] animate-pulse bg-[color:var(--color-surface-inset)]" />
      ))}
    </div>
  );
}
