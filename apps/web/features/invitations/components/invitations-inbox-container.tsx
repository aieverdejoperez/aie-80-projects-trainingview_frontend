'use client';

// invitations-inbox-container.tsx — wiring de la bandeja de invitaciones recibidas.
//
// Aquí vive todo lo que el view no puede tener: la query, la mutación de decisión y la
// navegación posterior. El view sólo emite intenciones.
//
// UN ÚNICO `pendingId` PARA TODAS LAS FILAS: sólo se puede estar resolviendo una invitación
// a la vez, así que la tarjeta que muta se bloquea sin que se bloqueen las demás. Con un
// booleano global, aceptar una congelaba la pantalla entera.
//
// LA NAVEGACIÓN AL ACEPTAR NO ES UN EXTRA. `landingHref` viene en la respuesta porque el
// servidor es el único que sabe qué acaba de crear; sin ella, aceptar deja a la persona
// exactamente donde estaba y la pregunta «vale, ¿y ahora dónde veo esto?» —que es la que
// Laurent hizo— se queda sin contestar. Si el servidor no manda destino, no se navega: es
// mejor quedarse que llevar a alguien a una lista vacía.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useMemo, useState } from 'react';

import type { InvitationDecision } from '../api/contracts/received-invitations.contract';
import { useDecideInvitationMutation, useReceivedInvitationsQuery } from '../api/queries';
import { InvitationsInboxView } from './invitations-inbox-view';

export function InvitationsInboxContainer() {
  const router = useLocalizedRouter();
  const { data, isPending, isError, refetch } = useReceivedInvitationsQuery();
  const decide = useDecideInvitationMutation();

  // Un instante por render que baja a todas las tarjetas (ver invitation-dates.ts).
  const now = useMemo(() => new Date(), []);

  const [pendingId, setPendingId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);

  function handleDecide(invitationId: string, decision: InvitationDecision) {
    setPendingId(invitationId);
    setFailedId(null);
    decide.mutate(
      { invitationId, decision },
      {
        onSuccess: (result) => {
          if (result.status === 'accepted' && result.landingHref) {
            router.push(result.landingHref);
          }
        },
        onError: () => setFailedId(invitationId),
        onSettled: () => setPendingId(null),
      },
    );
  }

  return (
    <InvitationsInboxView
      invitations={data?.invitations ?? []}
      loading={isPending}
      error={isError}
      now={now}
      pendingId={pendingId}
      failedId={failedId}
      onRetry={() => refetch()}
      onDecide={handleDecide}
    />
  );
}
