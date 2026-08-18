// Contenedor de Atletas · Solicitudes: query, decisión y estado de la mutación.

'use client';

import { useMemo, useState } from 'react';
import {
  useAthleteGroupsQuery,
  useAthleteRequestsQuery,
  useDecideAthleteRequestMutation,
} from '../api/queries';
import { AthleteInviteDialog } from './athlete-invite-dialog';
import { AthleteRequestsView } from './athlete-requests-view';

export function AthleteRequestsContainer() {
  const query = useAthleteRequestsQuery();
  const groups = useAthleteGroupsQuery();
  const [inviteOpen, setInviteOpen] = useState(false);
  const decide = useDecideAthleteRequestMutation();
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const now = useMemo(() => new Date(), []);

  // Solo se listan las que siguen pendientes: una solicitud ya resuelta que se quedara
  // en pantalla invitaría a decidirla dos veces.
  const incoming = (query.data?.incoming ?? []).filter((r) => r.status === 'pending');
  const sent = (query.data?.sent ?? []).filter((r) => r.status === 'pending');

  const run = (requestId: string, decision: 'accept' | 'reject') => {
    setDecisionError(null);
    setDecidingId(requestId);
    decide.mutate(
      { requestId, decision: { decision } },
      {
        onError: () =>
          setDecisionError(
            'No se pudo guardar la decisión. La solicitud sigue pendiente: inténtalo otra vez.',
          ),
        onSettled: () => setDecidingId(null),
      },
    );
  };

  return (
    <>
      <AthleteRequestsView
        incoming={incoming}
        sent={sent}
        isLoading={query.isPending}
        isError={query.isError}
        decidingId={decidingId}
        decisionError={decisionError}
        now={now}
        onAccept={(id) => run(id, 'accept')}
        onReject={(id) => run(id, 'reject')}
        onRetry={() => void query.refetch()}
        onOpenInvite={() => setInviteOpen(true)}
      />
      <AthleteInviteDialog
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        groups={groups.data?.groups.filter((g) => g.membership === 'owner') ?? []}
        initialGroupId={null}
      />
    </>
  );
}
