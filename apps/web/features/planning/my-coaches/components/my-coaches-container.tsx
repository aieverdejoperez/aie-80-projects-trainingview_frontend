'use client';

// my-coaches-container.tsx — wiring de planning/my-coaches (R014).
//
// Aquí vive TODO lo que el view no puede tener: las queries, las cinco mutaciones, el
// estado de los modales. El view sólo emite intenciones. El hilo de "Mensaje" NO se
// resuelve aquí: cruza a otra feature y lo aporta la capa de composición (B1).
//
// Un único `pendingId` para todas las mutaciones: sólo se puede estar resolviendo una
// fila a la vez, y así la fila que muta se bloquea sin que se bloqueen las demás. Con
// un booleano global, aceptar una solicitud congelaba la pantalla entera.

import { useMemo, useState } from 'react';

import { useSeasonListQuery } from '../../seasons/api/queries';
import type {
  Coach,
  CoachAccess,
  CoachRequestDecision,
  InviteCoachRequest,
} from '../api/contracts/my-coaches.contract';
import {
  useAddCoachGrantMutation,
  useDecideCoachRequestMutation,
  useEndCoachRelationshipMutation,
  useInviteCoachMutation,
  useMyCoachesQuery,
  usePersonActivityQuery,
  useRemoveCoachGrantMutation,
  useResendCoachInviteMutation,
  useUpdateCoachAccessMutation,
} from '../api/queries';
import { AddGrantModal } from './add-grant-modal';
import { CoachAccessModal } from './coach-access-modal';
import { EndCoachModal } from './end-coach-modal';
import { InviteCoachModal } from './invite-coach-modal';
import { MyCoachesView } from './my-coaches-view';
import { PersonDetailPanel } from './person-detail-panel';

export interface MyCoachesContainerProps {
  /**
   * Abre el hilo de mensajes CON esa persona. No se resuelve aquí: cruzar a
   * `features/messaging` desde `features/planning` es la violación B1, así que lo aporta
   * la capa de composición (`components/coaches/my-coaches-with-messaging.tsx`).
   */
  onMessageCoach: (coachId: string) => void;
  messagingBusy: boolean;
  messagingError: boolean;
}

export function MyCoachesContainer({
  onMessageCoach,
  messagingBusy,
  messagingError,
}: MyCoachesContainerProps) {
  const { data, isPending, isError, refetch } = useMyCoachesQuery();

  // Un instante por render que baja a todas las filas (ver roster-dates.ts).
  const now = useMemo(() => new Date(), []);

  const [inviteOpen, setInviteOpen] = useState(false);
  /**
   * Coach que se está RE-invitando. Con él, el modal llega precargado; sin él (botón de la
   * cabecera) sale en blanco, que es lo correcto para invitar a alguien nuevo.
   */
  const [reinviteCoach, setReinviteCoach] = useState<Coach | null>(null);
  /**
   * QUÉ CONCESIÓN se está editando: persona Y ámbito. Guardar sólo el id de la persona
   * no bastaba —quien tiene acceso a dos temporadas tiene dos juegos de permisos— y el
   * modal acababa abriendo el primero que encontrase.
   */
  const [accessTarget, setAccessTarget] = useState<{
    coachId: string;
    grantId: string;
  } | null>(null);
  /** Persona con la ficha abierta. `null` = ninguna, y entonces su registro ni se pide. */
  const [personId, setPersonId] = useState<string | null>(null);
  const [endCoachId, setEndCoachId] = useState<string | null>(null);
  /** Persona a la que se le va a DAR acceso a otra temporada. `null` = diálogo cerrado. */
  const [addGrantCoachId, setAddGrantCoachId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const invite = useInviteCoachMutation();
  const resend = useResendCoachInviteMutation();
  const decide = useDecideCoachRequestMutation();
  const updateAccess = useUpdateCoachAccessMutation();
  const addGrant = useAddCoachGrantMutation();
  const removeGrant = useRemoveCoachGrantMutation();
  const endRelationship = useEndCoachRelationshipMutation();

  /**
   * Temporadas a las que se puede invitar a un coach. Se leen de `planning/seasons`, que
   * es la MISMA sub-feature de `planning` (no cruza la frontera B1: el guard mira el
   * primer segmento, y ya hay precedente en `library-container.tsx`).
   *
   * Sólo se pasa `id` y `name`: el modal no necesita saber nada más de una temporada, y
   * darle el objeto entero lo ataría a un contrato que no es suyo.
   */
  const seasonsQuery = useSeasonListQuery();
  const seasonOptions = useMemo(
    () =>
      (seasonsQuery.data?.seasons ?? []).map((s) => ({
        id: s.id,
        name: s.name,
      })),
    [seasonsQuery.data],
  );

  const coaches = data?.coaches ?? [];
  const accessCoach = coaches.find((c) => c.id === accessTarget?.coachId) ?? null;
  const endCoach = coaches.find((c) => c.id === endCoachId) ?? null;
  const personCoach = coaches.find((c) => c.id === personId) ?? null;

  /**
   * QUÉ HA HECHO esa persona sobre mí. Se pide sólo al abrir la ficha, no con la lista.
   *
   * SIN `seasonId`, a propósito: esta pantalla no sabe en qué temporada está —su clave de
   * query tampoco lo lleva— y filtrar por una temporada que la lista ignora daría una
   * ficha que se contradice con la fila de la que se abrió. Cada entrada dice de qué
   * temporada es, que es lo que hoy se puede sostener.
   */
  const activity = usePersonActivityQuery(personId);

  function handleInviteSubmit(body: InviteCoachRequest) {
    invite.mutate(body, { onSuccess: () => setInviteOpen(false) });
  }

  function handleResend(coachId: string) {
    setPendingId(coachId);
    resend.mutate(coachId, { onSettled: () => setPendingId(null) });
  }

  function handleDecide(requestId: string, decision: CoachRequestDecision) {
    setPendingId(requestId);
    decide.mutate({ requestId, decision }, { onSettled: () => setPendingId(null) });
  }

  function handleAccessSubmit(coachId: string, grantId: string, access: CoachAccess) {
    updateAccess.mutate({ coachId, grantId, access }, { onSuccess: () => setAccessTarget(null) });
  }

  function handleEndConfirm(coachId: string) {
    endRelationship.mutate(coachId, { onSuccess: () => setEndCoachId(null) });
  }

  return (
    <>
      <MyCoachesView
        coaches={coaches}
        requests={data?.requests ?? []}
        loading={isPending}
        error={isError}
        now={now}
        onMessageCoach={onMessageCoach}
        messagingBusy={messagingBusy}
        pendingId={pendingId}
        onRetry={() => refetch()}
        onInvite={(coach) => {
          setReinviteCoach(coach ?? null);
          setInviteOpen(true);
        }}
        onResendInvite={handleResend}
        onDecideRequest={handleDecide}
        onOpenAccess={(coachId, grantId) => setAccessTarget({ coachId, grantId })}
        onAddGrant={setAddGrantCoachId}
        onRemoveGrant={(coachId, grantId) => {
          setPendingId(coachId);
          removeGrant.mutate({ coachId, grantId }, { onSettled: () => setPendingId(null) });
        }}
        onOpenPerson={setPersonId}
        onEndRelationship={setEndCoachId}
      />

      <InviteCoachModal
        open={inviteOpen}
        onOpenChange={(open) => {
          setInviteOpen(open);
          if (!open) setReinviteCoach(null);
        }}
        prefill={reinviteCoach}
        submitting={invite.isPending}
        submitError={invite.isError}
        seasons={seasonOptions}
        onSubmit={handleInviteSubmit}
      />

      <PersonDetailPanel
        coach={personCoach}
        open={personCoach !== null}
        onOpenChange={(open) => !open && setPersonId(null)}
        now={now}
        entries={activity.data?.entries ?? []}
        hasMore={activity.data?.hasMore ?? false}
        activityLoading={activity.isPending}
        activityError={activity.isError}
        onRetryActivity={() => activity.refetch()}
      />

      <AddGrantModal
        coach={coaches.find((c) => c.id === addGrantCoachId) ?? null}
        seasons={seasonOptions}
        submitting={addGrant.isPending}
        submitError={addGrant.isError}
        onOpenChange={(open) => !open && setAddGrantCoachId(null)}
        onSubmit={(coachId, body) =>
          addGrant.mutate({ coachId, body }, { onSuccess: () => setAddGrantCoachId(null) })
        }
      />

      <CoachAccessModal
        coach={accessCoach}
        grantId={accessTarget?.grantId ?? null}
        open={accessCoach !== null}
        onOpenChange={(open) => !open && setAccessTarget(null)}
        submitting={updateAccess.isPending}
        submitError={updateAccess.isError}
        onSubmit={handleAccessSubmit}
      />

      <EndCoachModal
        coach={endCoach}
        open={endCoach !== null}
        onOpenChange={(open) => !open && setEndCoachId(null)}
        submitting={endRelationship.isPending}
        submitError={endRelationship.isError}
        onConfirm={handleEndConfirm}
      />
    </>
  );
}
