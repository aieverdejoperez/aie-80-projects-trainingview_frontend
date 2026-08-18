'use client';

// proposals-container.tsx — wiring de train-link/proposals. Cablea useProposalsQuery
// + mutations crear/aceptar/rechazar. Renderiza <ProposalsView/>. Invalida la query
// al completar cada acción para reflejar el nuevo estado.
//
// v0 estructura-antes-de-mockup: "Nueva propuesta" envía un borrador placeholder
// (el formulario/modal real de creación llega con diseño). El contrato exige
// coachId/athleteId/serviceName/priceCents/currency, así que se mandan valores
// mínimos válidos hasta que exista la UI de captura.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { Proposal } from '../api/contracts/proposals.contract';
import {
  useCreateProposalMutation,
  useProposalsQuery,
  useUpdateProposalMutation,
} from '../api/queries';
import { ProposalsView } from './proposals-view';

export function ProposalsContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useProposalsQuery();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['train-link', 'proposals'] });
  const create = useCreateProposalMutation({ onSuccess: invalidate });
  const update = useUpdateProposalMutation({ onSuccess: invalidate });

  const handleAccept = (proposal: Proposal) => {
    setPendingId(proposal.id);
    update.mutate(
      { id: proposal.id, body: { status: 'accepted' } },
      { onSettled: () => setPendingId(null) },
    );
  };
  const handleReject = (proposal: Proposal) => {
    setPendingId(proposal.id);
    update.mutate(
      { id: proposal.id, body: { status: 'rejected' } },
      { onSettled: () => setPendingId(null) },
    );
  };
  const handleCreate = () => {
    create.mutate({
      coachId: 'coach-placeholder',
      athleteId: 'athlete-placeholder',
      serviceName: 'Nueva propuesta',
      priceCents: 0,
      currency: 'EUR',
    });
  };

  return (
    <ProposalsView
      proposals={data?.proposals ?? []}
      loading={isPending}
      error={isError}
      pendingId={pendingId}
      creating={create.isPending}
      onAccept={handleAccept}
      onReject={handleReject}
      onCreate={handleCreate}
    />
  );
}
