'use client';

// figma-frame: /train-link/proposals
// proposals-view.tsx — visual PURO de train-link/proposals (propuestas coach↔atleta).
// Recibe ProposalsViewProps; NO importa api/ (B8). v0 estructura-antes-de-mockup.

import { Button, Card, CardBody, Icon, Pill, Text } from '@/shared/ui';
import type { Proposal, ProposalStatus } from '../api/contracts/proposals.contract';
import type { ProposalsViewProps } from './proposals-view-props';

function formatMoney(cents: number, currency: string): string {
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency });
}

const STATUS_LABEL: Record<ProposalStatus, string> = {
  sent: 'Enviada',
  accepted: 'Aceptada',
  rejected: 'Rechazada',
  expired: 'Caducada',
};

const STATUS_TONE: Record<ProposalStatus, 'primary' | 'neutral' | 'success' | 'danger'> = {
  sent: 'primary',
  accepted: 'success',
  rejected: 'danger',
  expired: 'neutral',
};

export function ProposalsView({
  proposals,
  loading,
  error,
  pendingId,
  creating,
  onAccept,
  onReject,
  onCreate,
}: ProposalsViewProps) {
  return (
    <div data-page-id="PAGE-R037-proposals" data-figma-frame="R037" className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
              Train-Link
            </span>
            <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
              R037
            </span>
          </div>
          <Text as="h2" size="2xl" weight="semibold" tone="strong">
            Propuestas
          </Text>
          <Text size="sm" tone="muted">
            Propuestas de servicio entre coach y atleta. Acepta o rechaza las recibidas.
          </Text>
        </div>
        <Button
          eventId="trainlink.proposals.create"
          size="sm"
          loading={creating}
          iconLeft={<Icon name="plus" size={16} />}
          onClick={onCreate}
        >
          Nueva propuesta
        </Button>
      </header>

      {loading ? (
        <ProposalsSkeleton />
      ) : error ? (
        <EmptyBox>No se pudieron cargar las propuestas. Reintenta en unos segundos.</EmptyBox>
      ) : proposals.length === 0 ? (
        <EmptyBox>Aún no tienes propuestas.</EmptyBox>
      ) : (
        <ul className="flex flex-col gap-3">
          {proposals.map((proposal) => (
            <li key={proposal.id}>
              <ProposalItem
                proposal={proposal}
                pending={pendingId === proposal.id}
                onAccept={() => onAccept(proposal)}
                onReject={() => onReject(proposal)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProposalItem({
  proposal,
  pending,
  onAccept,
  onReject,
}: {
  proposal: Proposal;
  pending: boolean;
  onAccept: () => void;
  onReject: () => void;
}) {
  const actionable = proposal.status === 'sent';
  return (
    <Card>
      <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Text as="span" weight="semibold" truncate className="text-base">
              {proposal.serviceName}
            </Text>
            <Pill tone={STATUS_TONE[proposal.status]} variant="outline">
              {STATUS_LABEL[proposal.status]}
            </Pill>
          </div>
          <Text size="sm" tone="muted" className="mt-0.5">
            {formatMoney(proposal.priceCents, proposal.currency)}
          </Text>
        </div>

        {actionable ? (
          <div className="flex shrink-0 gap-2">
            <Button
              eventId="trainlink.proposals.reject"
              eventProps={{ proposalId: proposal.id }}
              variant="ghost"
              size="sm"
              loading={pending}
              onClick={onReject}
            >
              Rechazar
            </Button>
            <Button
              eventId="trainlink.proposals.accept"
              eventProps={{ proposalId: proposal.id }}
              size="sm"
              loading={pending}
              onClick={onAccept}
            >
              Aceptar
            </Button>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

function EmptyBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function ProposalsSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="h-[76px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
